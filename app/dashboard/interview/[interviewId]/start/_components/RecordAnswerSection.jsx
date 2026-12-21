'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { db } from '@/utils/db';
import Webcam from 'react-webcam';
import { AlertCircle, Mic, RefreshCw, Square, Video, VideoOff } from 'lucide-react';
import { toast } from 'sonner';
import { generateInterviewContent } from '@/utils/GrokAIModal';
import { transcribeAudioBlob } from '@/utils/whisperFallback';
import { UserAnswer } from '@/utils/schema';
import { useUser } from '@clerk/nextjs';
import { card, chip, focus, primary } from '@/components/interviewStyles';
import moment from 'moment';
import AnswerVideo from '@/components/AnswerVideo';
import RecordVideoSwitch from '@/components/RecordVideoSwitch';
import { canRecordVideo, isPhoneOrTablet, startVideoRecording } from '@/utils/videoRecorder';
import { uploadAttempt } from '@/utils/cloudVideos';
import { getCameraChoice, getRecordPref, saveAttempt, setRecordPref } from '@/utils/videoStore';

function RecordAnswerSection({ mockInterviewQuestion, activeQuestionIndex, interviewData, onAnswerSaved, onBusyChange, onResult }) {
  const [userAnswer, setUserAnswer] = useState('');
  const [interimText, setInterimText] = useState('');
  const { user } = useUser();
  const [loading, setLoading] = useState(false);
  const [webCamEnabled, setWebCamEnabled] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [micError, setMicError] = useState(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [transcribing, setTranscribing] = useState(false);
  const [modelProgress, setModelProgress] = useState(null);
  const [result, setResult] = useState(null); // score of the answer just given
  const [videoCount, setVideoCount] = useState(0);
  const [view, setView] = useState('camera'); // camera | recordings
  const [scoringFailed, setScoringFailed] = useState(false);
  const [seconds, setSeconds] = useState(0);

  // Video of the answer (optional)
  const [recordVideo, setRecordVideo] = useState(false);
  const [videoSupported, setVideoSupported] = useState(false);
  const [silentVideo, setSilentVideo] = useState(false);
  const [isFilming, setIsFilming] = useState(false);
  const [videoVersion, setVideoVersion] = useState(0); // bumps when a new video is saved
  const webcamRef = useRef(null);
  const filmingRef = useRef(null); // promise of the running recorder
  const videoBlobRef = useRef(null); // promise of the finished video, waiting for the answer to be saved

  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const fallbackStreamRef = useRef(null);
  const analyserRef = useRef(null);
  const animFrameRef = useRef(null);
  const audioCtxRef = useRef(null);
  const wantRecordingRef = useRef(false); // tracks user intent, so we can auto-restart after mobile browsers auto-stop
  const restartTimeoutRef = useRef(null);
  const sessionFinalTextRef = useRef(''); // cumulative final text already appended for the CURRENT recognition instance

  // Pick up the choice made on the previous screen
  useEffect(() => {
    const supported = canRecordVideo();
    setVideoSupported(supported);
    setSilentVideo(isPhoneOrTablet());
    const camera = getCameraChoice();
    const record = supported && getRecordPref();
    setRecordVideo(record);
    setWebCamEnabled(camera === 'on' || (record && camera !== 'off'));
  }, []);

  const toggleRecordVideo = (on) => {
    setRecordVideo(on);
    setRecordPref(on);
    if (on) setWebCamEnabled(true);
  };

  const startFilming = () => {
    videoBlobRef.current = null;
    const stream = webcamRef.current?.video?.srcObject;
    if (!recordVideo || !webCamEnabled) return;
    if (!stream) {
      toast.warning('The camera is not ready yet, so this answer has no video.');
      return;
    }
    setIsFilming(true);
    filmingRef.current = startVideoRecording(stream).catch((err) => {
      console.error('Video recording failed:', err);
      toast.warning('Video could not be recorded. Your spoken answer still counts.');
      setIsFilming(false);
      return null;
    });
  };

  // Stops the camera recording and keeps the result until the answer is saved
  const stopFilming = () => {
    const running = filmingRef.current;
    if (!running) return;
    filmingRef.current = null;
    setIsFilming(false);
    videoBlobRef.current = running.then((r) => r?.stop() ?? null);
  };

  const busy = isRecording || transcribing || loading;
  useEffect(() => { onBusyChange?.(busy); }, [busy]);
  useEffect(() => { onResult?.(result); }, [result]);

  useEffect(() => {
    if (!isRecording) return;
    setSeconds(0);
    const startedAt = Date.now();
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 500);
    return () => clearInterval(id);
  }, [isRecording]);

  // Animate waveform using Web Audio API. Pass an existing MediaStream to
  // analyze it directly — IMPORTANT on mobile: requesting a second,
  // independent getUserMedia stream while the native SpeechRecognition
  // engine is also trying to capture the mic can starve it of audio on
  // some Android devices (recording looks like it's happening because our
  // own stream works, but the recognizer never gets real audio and
  // silently produces no transcript). When no stream is passed (native
  // recognition path, which owns mic capture internally and gives us no
  // access to it), fall back to a synthetic pulse instead of touching the
  // mic ourselves.
  const startWaveform = async (existingStream) => {
    if (!existingStream) {
      startSyntheticPulse();
      return;
    }
    // Recognition auto-restarts on mobile can re-fire onstart; avoid stacking
    // multiple live AudioContexts when that happens.
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(existingStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const tick = () => {
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setAudioLevel(avg);
        animFrameRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch (_) {
      // silent — waveform is decorative
    }
  };

  // Purely decorative "breathing" pulse for the native recognition path,
  // where we deliberately avoid opening our own mic stream (see above).
  const startSyntheticPulse = () => {
    const tick = () => {
      const t = Date.now() / 300;
      setAudioLevel(90 + Math.sin(t) * 40);
      animFrameRef.current = requestAnimationFrame(tick);
    };
    tick();
  };

  const stopWaveform = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    // Only close if AudioContext exists and is NOT already closed
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => { });
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  };

  // Pick a MediaRecorder mime type the current browser actually supports.
  const pickAudioMimeType = () => {
    const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac'];
    for (const type of candidates) {
      if (window.MediaRecorder?.isTypeSupported?.(type)) return type;
    }
    return undefined; // let the browser pick a default
  };

  // Fallback for browsers with no native SpeechRecognition (Safari/iOS, Firefox):
  // record raw audio and transcribe it on-device with a small Whisper model.
  const startFallbackRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      fallbackStreamRef.current = stream;

      const mimeType = pickAudioMimeType();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        fallbackStreamRef.current?.getTracks().forEach((t) => t.stop());
        fallbackStreamRef.current = null;
        stopWaveform();
        setIsRecording(false);

        const blob = new Blob(audioChunksRef.current, { type: mimeType || 'audio/webm' });
        audioChunksRef.current = [];
        if (blob.size < 1000) return; // essentially silent/empty

        setTranscribing(true);
        try {
          const text = await transcribeAudioBlob(blob, (progress) => {
            if (progress?.status === 'progress' && progress.total) {
              setModelProgress(Math.round((progress.loaded / progress.total) * 100));
            }
          });
          setModelProgress(null);
          if (text) {
            setUserAnswer((prev) => (prev ? prev + ' ' : '') + text);
          } else {
            toast.error("Couldn't make out any speech — please try again.");
          }
        } catch (err) {
          console.error('On-device transcription failed:', err);
          toast.error('Transcription failed. Please try again.');
        }
        setTranscribing(false);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      wantRecordingRef.current = true;
      setIsRecording(true);
      setMicError(null);
      startWaveform(stream); // reuse the same stream instead of opening a second mic capture
    } catch (err) {
      console.error('Mic access failed:', err);
      stopFilming();
      setMicError('Microphone access denied or unavailable. Please allow microphone permissions and try again.');
      toast.error('Microphone permission denied.');
    }
  };

  const stopFallbackRecording = () => {
    wantRecordingRef.current = false;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
  };

  // Initialize and start speech recognition
  const startRecording = useCallback(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      // No native speech engine (Safari/iOS, Firefox) — transcribe on-device instead.
      startFallbackRecording();
      return;
    }

    // Mic access + Speech Recognition both require a secure context.
    // On a phone this bites people testing over a plain http://<lan-ip> address.
    if (!window.isSecureContext) {
      stopFilming();
      setMicError('Voice input needs a secure connection (https://). It won\'t work over a plain http:// address, even on your local network.');
      toast.error('Insecure connection — voice input is blocked.');
      return;
    }

    wantRecordingRef.current = true;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsRecording(true);
      setMicError(null);
      sessionFinalTextRef.current = ''; // fresh recognition session (first start or an auto-restart)
      startWaveform();
    };

    recognition.onresult = (event) => {
      // Recompute the full final transcript for THIS session from scratch on
      // every event, instead of trusting event.resultIndex. Some Android
      // Chrome builds re-fire onresult with isFinal:true for the same result
      // slot as it keeps growing word-by-word (rather than firing once when
      // truly final), and resultIndex doesn't reliably skip past what we
      // already processed — incrementally appending on that basis causes the
      // transcript to snowball into repeated, ever-growing duplicates.
      let finalTranscript = '';
      let interim = '';

      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript + ' ';
        } else {
          interim += event.results[i][0].transcript;
        }
      }

      const previous = sessionFinalTextRef.current;
      const delta = finalTranscript.startsWith(previous)
        ? finalTranscript.slice(previous.length)
        : finalTranscript; // text was revised rather than extended — safe fallback

      if (delta) {
        setUserAnswer(prev => prev + delta);
      }
      sessionFinalTextRef.current = finalTranscript;
      setInterimText(interim);
    };

    // Errors that mean "give up" — anything else, mobile Chrome/Edge throw
    // routinely (e.g. a short gap in speech) and recognition should just restart.
    const FATAL_ERRORS = new Set(['not-allowed', 'service-not-allowed', 'audio-capture']);

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicError('Microphone access denied. Please allow microphone permissions and try again.');
        toast.error('Microphone permission denied.');
      } else if (event.error === 'audio-capture') {
        setMicError('No microphone was found. Please check your device and try again.');
        toast.error('No microphone detected.');
      } else if (event.error === 'network') {
        // Chrome/Edge speech recognition sends audio to a cloud service — this
        // fires when the phone has a flaky connection.
        toast.warning('Network issue during speech recognition — retrying...');
      } else if (event.error === 'no-speech') {
        // Common on mobile after a few seconds of silence; not fatal, we restart below.
      } else {
        toast.error(`Speech error: ${event.error}`);
      }

      if (FATAL_ERRORS.has(event.error)) {
        wantRecordingRef.current = false;
        setIsRecording(false);
        stopWaveform();
        stopFilming();
      }
    };

    recognition.onend = () => {
      // Android Chrome/Edge frequently auto-stop recognition after a short pause
      // even with continuous:true. If the user hasn't clicked "Stop", restart it
      // transparently instead of dropping their recording session.
      if (wantRecordingRef.current) {
        restartTimeoutRef.current = setTimeout(() => {
          if (wantRecordingRef.current) {
            try {
              recognition.start();
            } catch (_) {
              // start() can throw if called too soon after stop; a fresh instance is more reliable.
              startRecording();
            }
          }
        }, 250);
        return;
      }
      setIsRecording(false);
      setInterimText('');
      stopWaveform();
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, []);

  const stopRecording = useCallback(() => {
    wantRecordingRef.current = false;
    if (restartTimeoutRef.current) {
      clearTimeout(restartTimeoutRef.current);
      restartTimeoutRef.current = null;
    }

    if (mediaRecorderRef.current) {
      stopFallbackRecording();
      return;
    }

    stopWaveform();
    if (recognitionRef.current) {
      // Don't flip isRecording here — recognition.stop() still delivers a
      // trailing final onresult before onend fires. Setting it early races
      // that last chunk and can save a truncated (or empty) answer. The
      // onend handler's non-restart branch is the one true "fully stopped"
      // signal, so let it flip isRecording once the transcript is final.
      recognitionRef.current.stop();
    } else {
      setIsRecording(false);
    }
  }, []);

  const StartStopRecording = () => {
    if (isRecording) {
      stopFilming();
      stopRecording();
    } else {
      setResult(null);
      setScoringFailed(false);
      startFilming();
      startRecording();
    }
  };

  // Reset answer when question changes
  useEffect(() => {
    setUserAnswer('');
    setInterimText('');
    setResult(null);
    setScoringFailed(false);
    setView('camera');
    if (isRecording) stopRecording();
    stopFilming();
    videoBlobRef.current = null; // an unfinished answer is dropped, and so is its video
  }, [activeQuestionIndex]);

  // Make sure a pending auto-restart doesn't fire after the component is gone
  useEffect(() => {
    return () => {
      stopFilming();
      wantRecordingRef.current = false;
      if (restartTimeoutRef.current) clearTimeout(restartTimeoutRef.current);
      if (recognitionRef.current) recognitionRef.current.stop();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      fallbackStreamRef.current?.getTracks().forEach((t) => t.stop());
      stopWaveform();
    };
  }, []);

  // Save answer once recording has fully stopped AND (for the on-device
  // fallback) transcription has finished — the fallback flips isRecording
  // false immediately on stop, well before the async transcript is ready.
  useEffect(() => {
    if (!isRecording && !transcribing && userAnswer?.trim().length > 5) {
      UpdateUserAnswer();
    }
  }, [isRecording, transcribing]);

  const UpdateUserAnswer = async () => {
    if (!userAnswer?.trim() || userAnswer.trim().length <= 5) return;
    setLoading(true);
    setScoringFailed(false);
    const videoBlob = videoBlobRef.current;
    videoBlobRef.current = null;

    const feedbackPrompt = `Question: ${mockInterviewQuestion[activeQuestionIndex]?.question}
User Answer: ${userAnswer}

Based on the above interview question and user answer, provide a rating (1-10) and concise feedback (3-5 lines) on how to improve. Respond ONLY with valid JSON in this exact format:
{"rating": <number 1-10>, "feedback": "<feedback text>"}`;

    try {
      const mockJsonRespText = await generateInterviewContent(feedbackPrompt);
      const JsonFeedbackResp = JSON.parse(mockJsonRespText);

      const question = mockInterviewQuestion[activeQuestionIndex]?.question;

      // Every attempt is kept so progress can be reviewed later. Scores use the
      // latest attempt per question (see utils/answers.js).
      const resp = await db.insert(UserAnswer).values({
        mockIdRef: interviewData?.mockId,
        question,
        correctAns: mockInterviewQuestion[activeQuestionIndex]?.answer,
        userAns: userAnswer,
        feedback: JsonFeedbackResp?.feedback,
        rating: JsonFeedbackResp?.rating,
        userEmail: user?.emailAddresses?.[0]?.emailAddress,
        createdAt: moment().format('DD-MM-yyyy')
      });

      if (resp) {
        setResult({ rating: JsonFeedbackResp?.rating, feedback: JsonFeedbackResp?.feedback });
        setUserAnswer('');
        setInterimText('');
        onAnswerSaved?.();

        const blob = await videoBlob;
        if (blob) saveVideo(question, { blob, rating: JsonFeedbackResp?.rating, createdAt: Date.now() });
      }
    } catch (err) {
      console.error('Error generating feedback:', err);
      toast.error('Your answer could not be scored.');
      setScoringFailed(true);
      videoBlobRef.current = videoBlob; // keep the video for the next try
    }

    setLoading(false);
  };

  // Keeps a copy in this browser first, then uploads in the background so the
  // next question isn't held up. A failed upload can be retried from the player.
  const saveVideo = async (question, attempt) => {
    const interviewId = interviewData?.mockId;
    const savedHere = await saveAttempt(interviewId, question, attempt).then(() => true, (err) => {
      console.error('Saving the video in this browser failed:', err);
      return false;
    });
    if (savedHere) setVideoVersion((v) => v + 1);
    try {
      await uploadAttempt(interviewId, question, attempt);
      setVideoVersion((v) => v + 1);
    } catch (err) {
      console.error('Uploading the video failed:', err);
      toast.warning(savedHere
        ? err.status === 503
          ? 'Video saved in this browser only. Online storage is not set up on this site.'
          : 'Video saved in this browser, but not online yet. You can upload it from the player.'
        : 'Your answer was saved, but the video could not be.');
    }
  };

  const BARS = 16;
  const barScale = (i) => {
    if (!isRecording) return 0.2;
    const wave = Math.sin((Date.now() / 200 + i) * 1.5) * 0.5 + 0.5;
    return Math.max(0.2, Math.min(1, (audioLevel / 255) * 1.8 * wave + 0.2));
  };
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  const transcript = userAnswer || interimText;
  const showRecordings = view === 'recordings' && videoCount > 0;

  return (
    <section aria-label="Your answer" className={`${card} h-full p-4 flex flex-col`}>
      {videoCount > 0 && (
        <div className="mb-3 flex gap-1.5">
          <button type="button" aria-pressed={!showRecordings} onClick={() => setView('camera')} className={`h-11 lg:h-9 px-4 ${chip(!showRecordings)}`}>
            Camera
          </button>
          <button type="button" aria-pressed={showRecordings} disabled={busy} onClick={() => setView('recordings')} className={`h-11 lg:h-9 px-4 ${chip(showRecordings)}`}>
            My recordings ({videoCount})
          </button>
        </div>
      )}

      {/* Both views stay mounted, so the camera keeps running behind the recordings */}
      <div className={showRecordings ? 'flex-1 min-h-0 flex flex-col' : 'hidden'}>
        <AnswerVideo
          interviewId={interviewData?.mockId}
          question={mockInterviewQuestion[activeQuestionIndex]?.question}
          version={videoVersion}
          name={`answer-${activeQuestionIndex + 1}`}
          onCount={setVideoCount}
        />
      </div>

      <div className={showRecordings ? 'hidden' : 'flex-1 min-h-0 flex flex-col'}>
        <div className="relative aspect-video lg:aspect-auto lg:flex-1 lg:min-h-[120px] rounded-xl overflow-hidden border border-white/[0.06] bg-[#0a0e18]">
          {webCamEnabled ? (
            <Webcam
              ref={webcamRef}
              onUserMediaError={() => {
                setWebCamEnabled(false);
                toast.error('Camera unavailable. Allow camera access in your browser and try again.');
              }}
              mirrored={true}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-400">
              <VideoOff className="w-8 h-8" strokeWidth={1.5} />
              <p className="text-sm">{recordVideo ? 'Turn on your camera to record video' : 'Your camera is off'}</p>
            </div>
          )}

          {webCamEnabled && videoSupported && !recordVideo && !busy && (
            <div className="absolute top-3 left-3 flex items-center gap-3 h-11 pl-3 pr-1.5 rounded-xl bg-[#0a0e18]/85 text-slate-100 text-sm">
              Video isn&apos;t being recorded
              <button type="button" onClick={() => toggleRecordVideo(true)} className={`h-8 px-3 ${chip(true)}`}>Record it</button>
            </div>
          )}

          <div className="absolute bottom-3 left-3 flex items-center gap-2.5 h-9 px-3 rounded-lg bg-[#0a0e18]/85 text-slate-100 text-sm">
            {isRecording
              ? <span className="w-2 h-2 rounded-full bg-red-500 motion-safe:animate-pulse" />
              : <Mic className="w-4 h-4" />}
            {isRecording && (
              <span aria-hidden="true" className="hidden sm:flex items-center gap-[3px] h-4">
                {Array.from({ length: BARS }).map((_, i) => (
                  <span key={i} className="w-[3px] h-full rounded-full bg-indigo-300 transition-transform duration-100" style={{ transform: `scaleY(${barScale(i)})` }} />
                ))}
              </span>
            )}
            {isRecording ? (
              <span className="tabular-nums">{isFilming ? 'Recording video' : 'Recording voice'} · {clock}</span>
            ) : (
              <span>{transcribing ? 'Writing your transcript' : loading ? 'Scoring your answer' : 'Ready when you are'}</span>
            )}
          </div>

          <button
            type="button"
            disabled={isFilming}
            onClick={() => setWebCamEnabled(!webCamEnabled)}
            aria-label={webCamEnabled ? 'Turn camera off' : 'Turn camera on'}
            title={isFilming ? 'Stop recording first' : webCamEnabled ? 'Turn camera off' : 'Turn camera on'}
            className={`absolute top-3 right-3 w-11 h-11 rounded-xl bg-[#0a0e18]/85 text-slate-100 flex items-center justify-center hover:bg-[#0a0e18] disabled:opacity-50 disabled:cursor-not-allowed ${focus}`}
          >
            {webCamEnabled ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
          </button>
        </div>

        {(isRecording || transcript) && (
          <div className="mt-3 rounded-xl bg-white/[0.04] px-4 py-2.5 text-[15px]">
            <p className="sr-only">Live transcript</p>
            {/* column-reverse keeps the newest words in view */}
            <div className="max-h-[4.5rem] overflow-y-auto flex flex-col-reverse">
              <p className="leading-6">
                {userAnswer}
                {interimText && <span className="text-slate-400"> {interimText}</span>}
                {!transcript && <span className="text-slate-400">Start speaking and your words appear here.</span>}
              </p>
            </div>
          </div>
        )}

        {micError && (
          <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-400/[0.08] text-red-200 px-4 py-2.5 text-sm">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {micError}
          </p>
        )}

        {scoringFailed && !busy && (
          <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-x-4 rounded-xl border border-red-400/20 bg-red-400/[0.08] text-red-200 px-4 py-1 text-sm">
            <p>Your answer is still here, but it isn&apos;t scored or saved yet.</p>
            <button type="button" onClick={UpdateUserAnswer} className={`min-h-10 font-semibold underline underline-offset-4 rounded ${focus}`}>Score it again</button>
          </div>
        )}

        {transcribing && modelProgress !== null && (
          <p className="mt-2 text-sm text-slate-400">Downloading the speech model, {modelProgress}% (first time only)</p>
        )}

        <button
          type="button"
          disabled={loading || transcribing}
          onClick={StartStopRecording}
          className={`mt-3 w-full shrink-0 ${primary} ${isRecording ? '!bg-red-600 hover:!bg-red-700' : ''}`}
        >
          {loading ? <><RefreshCw className="w-4 h-4 animate-spin" /> Scoring your answer…</>
            : transcribing ? <><RefreshCw className="w-4 h-4 animate-spin" /> Writing your transcript…</>
            : isRecording ? <><Square className="w-3.5 h-3.5 fill-current" /> Stop Recording</>
            : <><Mic className="w-4 h-4" /> {result ? 'Answer again' : 'Record Answer'}</>}
        </button>

        {videoSupported && (
          <div className="mt-3 pt-3 border-t border-white/[0.08]">
            <RecordVideoSwitch on={recordVideo} onChange={toggleRecordVideo} disabled={isRecording} onColor="bg-indigo-500" className={`rounded-lg ${focus}`} />
            {recordVideo && silentVideo && (
              <p className="mt-2 text-sm text-slate-400">
                On phones the video has no sound, because the microphone is busy writing your transcript.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default RecordAnswerSection;

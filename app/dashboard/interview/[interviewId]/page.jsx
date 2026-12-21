"use client";
import React, { useEffect, useMemo, useState } from 'react';
import { fetchAnswers, fetchInterview } from '@/utils/api';
import { parseQuestions } from '@/utils/questions';
import Webcam from 'react-webcam';
import { AlertCircle, ArrowRight, FileText, Gauge, Mic, Video, VideoOff, Wifi } from 'lucide-react';
import Link from 'next/link';
import RecordVideoSwitch from '@/components/RecordVideoSwitch';
import { canRecordVideo } from '@/utils/videoRecorder';
import { latestAnswers } from '@/utils/answers';
import { card, cobaltCard, focus, heading } from '@/components/interviewStyles';
import { buttonStyle } from '@/components/ui/button';
import { useMicCheck } from '@/utils/useMicCheck';
import { getRecordPref, setCameraChoice, setRecordPref } from '@/utils/videoStore';

const STEPS = [
    { icon: Mic, tile: 'bg-[var(--peach)] text-[#0d1638]', title: 'Answer out loud', desc: 'Record each answer by voice, at your own pace.' },
    { icon: Gauge, tile: 'bg-[var(--ice)] text-[color:var(--ink)]', title: 'AI scores each answer', desc: 'Every answer gets a rating and specific tips.' },
    { icon: FileText, tile: 'bg-[#6f92ff] text-[#0d1638]', title: 'Get your report', desc: 'Review all feedback once you finish.' },
];

const MINUTES_PER_QUESTION = 2;

const countQuestions = (raw) => parseQuestions(raw).length || Number(process.env.NEXT_PUBLIC_INTERVIEW_QUESTIONS_COUNT) || null;

function averageRating(answers) {
    const ratings = answers.map((a) => parseFloat(a.rating)).filter(Number.isFinite);
    return ratings.length ? (ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(1) : null;
}

function Status({ icon: Icon, ok, problem, children }) {
    return (
        <li className={`inline-flex items-center gap-2 text-sm ${problem ? 'text-red-700 dark:text-red-300' : ok ? 'text-[color:var(--ink)]' : 'text-[color:var(--ink-soft)]'}`}>
            <Icon className={`w-4 h-4 shrink-0 ${ok ? 'text-emerald-600 dark:text-emerald-400' : ''}`} />
            {children}
        </li>
    );
}

function Interview({ params }) {
    const [interviewData, setInterviewData] = useState(null);
    const [lastAnswers, setLastAnswers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [camera, setCamera] = useState('off'); // off | starting | on | blocked
    const [online, setOnline] = useState(true);
    const [recordVideo, setRecordVideo] = useState(false);
    const [videoSupported, setVideoSupported] = useState(false);
    const mic = useMicCheck();

    const interviewId = React.use(params)?.interviewId;

    useEffect(() => {
        if (!interviewId) return;
        GetInterviewDetails();
    }, [interviewId]);

    const GetInterviewDetails = async () => {
        setLoading(true);
        setError(null);
        try {
            setInterviewData(await fetchInterview(interviewId));
            // Last score is a bonus, so a failure here must not block the page
            fetchAnswers(interviewId)
                .then((rows) => setLastAnswers(latestAnswers(rows)))
                .catch((err) => console.error('Could not load the last score:', err));
        } catch (err) {
            setError(err.status === 404
                ? "We couldn't find this interview. It may have been removed."
                : "Something went wrong while loading your interview. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        setVideoSupported(canRecordVideo());
        setRecordVideo(getRecordPref());
        const update = () => setOnline(navigator.onLine);
        update();
        window.addEventListener('online', update);
        window.addEventListener('offline', update);
        return () => {
            window.removeEventListener('online', update);
            window.removeEventListener('offline', update);
        };
    }, []);

    const cameraShown = camera === 'on' || camera === 'starting';

    const turnOnDevices = () => {
        if (!cameraShown) setCamera('starting');
        mic.start();
    };

    const toggleRecordVideo = (on) => {
        setRecordVideo(on);
        setRecordPref(on);
        if (on) turnOnDevices();
    };

    // Leaves the recording choice alone, so it still applies when the camera comes back on
    const turnCameraOff = () => setCamera('off');

    const techStack = useMemo(
        () => (interviewData?.jobDesc || '').split(/[,/|]/).map((t) => t.trim()).filter(Boolean),
        [interviewData]
    );
    const questionCount = useMemo(() => countQuestions(interviewData?.jsonMockResp), [interviewData]);
    const lastScore = useMemo(() => averageRating(lastAnswers), [lastAnswers]);

    const disabled = loading || !!error;
    const blocked = camera === 'blocked' || mic.status === 'blocked';
    const setupDone = camera === 'on' || mic.status === 'on' || blocked;
    const startHref = `/dashboard/interview/${interviewId}/start`;

    const startLink = (label, className, icon = null) => (
        <Link
            href={disabled ? '#' : startHref}
            aria-disabled={disabled}
            onClick={(e) => {
                if (disabled) e.preventDefault();
                else setCameraChoice(cameraShown); // a camera that is still starting counts as on
            }}
            className={`${className} ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
        >
            {label}
            {icon}
        </Link>
    );

    const facts = [
        { label: 'Experience', value: `${interviewData?.jobExperience} years` },
        { label: 'Questions', value: questionCount ?? '–' },
        { label: 'Estimated time', value: questionCount ? `${questionCount * MINUTES_PER_QUESTION} minutes` : '–' },
    ];

    return (
        <>
                <header className="mb-4 text-center">
                    <h1 className={`${heading} text-3xl`}>Let&apos;s get started</h1>
                    <p className="text-[color:var(--ink-soft)]">
                        Check that we can see and hear you, then start when you&apos;re ready.
                    </p>
                </header>

                <div className="flex-1 min-h-0 lg:max-h-[720px] grid grid-cols-1 lg:grid-cols-5 lg:grid-rows-[minmax(0,1fr)] gap-4">
                    {/* Camera and mic test, then start */}
                    <section aria-label="Camera and microphone" className={`${card} lg:col-span-3 min-h-0 p-4 flex flex-col`}>
                        <div className="relative aspect-video lg:aspect-auto lg:flex-1 lg:min-h-[140px] rounded-xl overflow-hidden border border-[color:var(--line)] bg-[var(--ice)]">
                            {cameraShown ? (
                                <Webcam
                                    onUserMedia={() => setCamera('on')}
                                    onUserMediaError={() => setCamera('blocked')}
                                    mirrored={true}
                                    className="absolute inset-0 w-full h-full object-cover"
                                />
                            ) : (
                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[color:var(--ink-soft)]">
                                    <VideoOff className="w-8 h-8" strokeWidth={1.5} />
                                    <p className="text-sm">{camera === 'blocked' ? 'Camera access is blocked' : recordVideo ? 'Turn on your camera to record video' : 'Your camera is off'}</p>
                                </div>
                            )}

                            {mic.status === 'on' && (
                                <div className="absolute bottom-3 left-3 flex items-center gap-2.5 rounded-lg bg-[#0a0e18]/85 text-slate-100 px-3 h-9 text-sm">
                                    <Mic className="w-4 h-4 shrink-0" />
                                    <span ref={mic.barsRef} aria-hidden="true" className="flex items-center gap-[3px]">
                                        {Array.from({ length: 10 }).map((_, i) => (
                                            <span key={i} className="w-1 h-3.5 rounded-full bg-indigo-300" style={{ opacity: 0.25 }} />
                                        ))}
                                    </span>
                                    <span role="status">{mic.heard ? 'We can hear you' : 'Say something to test'}</span>
                                </div>
                            )}
                            {cameraShown && (
                                <button
                                    type="button"
                                    onClick={turnCameraOff}
                                    aria-label="Turn camera off"
                                    title="Turn camera off"
                                    className={`absolute top-3 right-3 w-11 h-11 rounded-xl bg-[#0a0e18]/85 text-slate-100 flex items-center justify-center hover:bg-[#0a0e18] ${focus}`}
                                >
                                    <VideoOff className="w-5 h-5" />
                                </button>
                            )}
                        </div>

                        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
                            <Status icon={Video} ok={camera === 'on'} problem={camera === 'blocked'}>
                                {{ off: 'Camera off', starting: 'Starting camera…', on: 'Camera on', blocked: 'Camera blocked' }[camera]}
                            </Status>
                            <Status icon={Mic} ok={mic.status === 'on' && mic.heard} problem={mic.status === 'blocked'}>
                                {{ off: 'Mic not tested', asking: 'Waiting for mic…', on: mic.heard ? 'Mic working' : 'Listening…', blocked: 'Mic blocked' }[mic.status]}
                            </Status>
                            <Status icon={Wifi} ok={online} problem={!online}>
                                {online ? 'Online' : 'No internet'}
                            </Status>
                        </ul>

                        {blocked && (
                            <div role="alert" className="mt-3 rounded-xl border border-red-500/25 bg-red-500/10 text-red-800 dark:text-red-200 px-4 py-3 text-sm leading-relaxed">
                                <p>
                                    {mic.status === 'blocked'
                                        ? 'You need a microphone to answer. '
                                        : 'You can still answer with your voice. '}
                                    To fix this, click the icon next to the web address, allow access, then try again.
                                </p>
                                <button type="button" onClick={turnOnDevices} className={buttonStyle({ variant: 'secondary', size: 'sm', className: 'mt-2' })}>
                                    Try again
                                </button>
                            </div>
                        )}

                        {videoSupported && (
                            <div className="mt-3 pt-3 border-t border-[color:var(--line)]">
                                <RecordVideoSwitch on={recordVideo} onChange={toggleRecordVideo} onColor="bg-indigo-500" className={`rounded-lg ${focus}`} />
                            </div>
                        )}

                        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {setupDone ? (
                                <>
                                    <div className={camera === 'off' ? '' : 'sm:col-span-2'}>
                                        {startLink('Start interview', buttonStyle({ className: 'w-full' }), <ArrowRight className="w-4 h-4" />)}
                                    </div>
                                    {camera === 'off' && (
                                        <button type="button" onClick={turnOnDevices} className={buttonStyle({ variant: 'secondary' })}>
                                            <Video className="w-4 h-4" /> Turn camera on
                                        </button>
                                    )}
                                </>
                            ) : (
                                <>
                                    <button type="button" onClick={turnOnDevices} disabled={camera === 'starting'} className={buttonStyle()}>
                                        <Video className="w-4 h-4" />
                                        {camera === 'starting' ? 'Allow access in your browser…' : 'Turn on camera and mic'}
                                    </button>
                                    {startLink('Continue with voice only', buttonStyle({ variant: 'secondary', className: 'w-full' }))}
                                </>
                            )}
                        </div>
                    </section>

                    <div className="lg:col-span-2 min-h-0 flex flex-col gap-4 lg:overflow-y-auto">
                        {/* Interview summary */}
                        <section aria-label="Interview summary" className={`${cobaltCard} shrink-0 p-4 sm:px-5`}>
                            {loading ? (
                                <div role="status" aria-label="Loading your interview" className="motion-safe:animate-pulse">
                                    <div className="h-6 w-1/2 rounded-md bg-white/20" />
                                    <div className="mt-6 space-y-5">
                                        {[0, 1, 2].map((i) => <div key={i} className="h-4 rounded-md bg-white/15" />)}
                                    </div>
                                </div>
                            ) : error ? (
                                <p className="flex items-start gap-3 leading-relaxed">
                                    <AlertCircle className="h-5 w-5 mt-0.5 shrink-0" />
                                    {error}
                                </p>
                            ) : (
                                <>
                                    <h2 className={`${heading} text-2xl capitalize break-words`}>{interviewData.jobPosition}</h2>
                                    {techStack.length > 0 && (
                                        <p className="mt-0.5 text-sm text-white/80 break-words">{techStack.join(', ')}</p>
                                    )}
                                    <dl className="mt-3 pt-3 border-t border-white/20 grid grid-cols-2 gap-x-6 gap-y-3">
                                        {facts.map((f) => (
                                            <div key={f.label}>
                                                <dt className="text-sm text-white/80">{f.label}</dt>
                                                <dd className="font-medium tabular-nums">{f.value}</dd>
                                            </div>
                                        ))}
                                        {lastScore && (
                                            <div>
                                                <dt className="text-sm text-white/80">Last score</dt>
                                                <dd className="flex flex-wrap items-baseline gap-x-3">
                                                    <span className="font-medium tabular-nums">{lastScore}/10</span>
                                                    <Link href={`/dashboard/interview/${interviewId}/feedback`} className="text-sm font-medium underline underline-offset-4 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
                                                        View feedback
                                                    </Link>
                                                </dd>
                                            </div>
                                        )}
                                    </dl>
                                </>
                            )}
                        </section>

                        {/* How it works */}
                        <section className={`${card} flex-1 p-4 sm:px-5`}>
                            <h2 className={`${heading} text-lg`}>How it works</h2>
                            <ol className="mt-3 flex flex-col gap-3">
                                {STEPS.map((step) => (
                                    <li key={step.title} className="flex gap-3.5">
                                        <span className={`w-9 h-9 mt-0.5 shrink-0 rounded-xl flex items-center justify-center ${step.tile}`}>
                                            <step.icon className="w-5 h-5" strokeWidth={1.75} />
                                        </span>
                                        <div>
                                            <h3 className="text-[15px] font-medium">{step.title}</h3>
                                            <p className="text-sm text-[color:var(--ink-soft)]">{step.desc}</p>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                            <p className="mt-4 pt-3 border-t border-[color:var(--line)] text-sm text-[color:var(--ink-soft)] lg:[@media(max-height:760px)]:hidden">
                                Sit somewhere quiet and face a light or window.
                            </p>
                        </section>
                    </div>
                </div>
        </>
    );
}

export default Interview;

'use client';
import { Volume2, VolumeX } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { cobaltCard, heading } from '@/components/interviewStyles';
import { buttonStyle } from '@/components/ui/button';

// Android Chrome/Edge return an empty voice list on the very first call —
// voices only show up once 'voiceschanged' fires, sometimes a beat later.
function getVoicesAsync() {
  return new Promise((resolve) => {
    const existing = window.speechSynthesis.getVoices();
    if (existing.length > 0) {
      resolve(existing);
      return;
    }
    const onVoicesChanged = () => {
      window.speechSynthesis.removeEventListener('voiceschanged', onVoicesChanged);
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged);
    // Fallback in case the event never fires on some engines
    setTimeout(() => resolve(window.speechSynthesis.getVoices()), 1000);
  });
}

function pickVoice(voices) {
  return (
    voices.find((v) => v.lang === 'en-US' && /Google|Microsoft/i.test(v.name)) ||
    voices.find((v) => v.lang === 'en-US') ||
    voices.find((v) => v.lang?.startsWith('en')) ||
    voices[0] ||
    null
  );
}

/** `quiet` stops the reading voice, so it isn't picked up while an answer is recorded. */
function QuestionSection({ question, quiet }) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const keepAliveRef = useRef(null);

  // Cancel speech on question change / unmount so two answers never overlap
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (keepAliveRef.current) clearInterval(keepAliveRef.current);
      setIsSpeaking(false);
    };
  }, [question, quiet]);

  const textToSpeech = async (text) => {
    if (!('speechSynthesis' in window)) {
      alert('Sorry, your browser does not support text to speech.');
      return;
    }

    // If already speaking → stop
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      if (keepAliveRef.current) clearInterval(keepAliveRef.current);
      setIsSpeaking(false);
      return;
    }

    // Cancel any ongoing speech before starting new
    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);
    speech.rate = 0.95;
    speech.pitch = 1;
    speech.volume = 1;

    const voice = pickVoice(await getVoicesAsync());
    if (voice) {
      speech.voice = voice;
      speech.lang = voice.lang;
    }

    speech.onstart = () => {
      setIsSpeaking(true);
      // Chrome (desktop + Android) silently pauses speech after ~15s on some
      // versions; nudging pause/resume periodically keeps it talking.
      keepAliveRef.current = setInterval(() => {
        if (window.speechSynthesis.speaking) {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        }
      }, 10000);
    };
    speech.onend = () => {
      setIsSpeaking(false);
      if (keepAliveRef.current) clearInterval(keepAliveRef.current);
    };
    speech.onerror = () => {
      setIsSpeaking(false);
      if (keepAliveRef.current) clearInterval(keepAliveRef.current);
    };

    window.speechSynthesis.speak(speech);
  };

  if (!question) return null;

  return (
    <section className={`${cobaltCard} shrink-0 p-4 sm:px-5 pb-2`}>
      <h2 className={`${heading} leading-snug break-words lg:max-h-[30vh] lg:overflow-y-auto ${question.length > 160 ? 'text-lg' : 'text-xl'}`}>
        {question}
      </h2>
      <button
        type="button"
        disabled={quiet}
        onClick={() => textToSpeech(question)}
        className={buttonStyle({ variant: 'secondary', size: 'sm', className: 'mt-3 mb-2' })}
      >
        {isSpeaking ? <><VolumeX className="w-4 h-4" /> Stop reading</> : <><Volume2 className="w-4 h-4" /> Read aloud</>}
      </button>
    </section>
  );
}

export default QuestionSection;

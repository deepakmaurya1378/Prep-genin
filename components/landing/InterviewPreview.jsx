"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, Sparkles, Star } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import RoomScene from "@/components/landing/RoomScene";

// Sample session the hero demo loops through. Illustrative only.
const SCRIPT = [
  {
    role: "Frontend Engineer · 2 yrs",
    q: "How would you speed up a React list that renders 10,000 rows?",
    a: "I'd virtualize the list so only visible rows mount, memoize row components, and keep keys stable…",
    rating: 8,
    tip: "Strong answer. Mention measuring first with the React Profiler.",
  },
  {
    role: "Backend Engineer · 3 yrs",
    q: "Walk me through how you'd design a rate limiter for a public API.",
    a: "I'd use a token bucket per API key stored in Redis, with a sliding window as a fallback…",
    rating: 9,
    tip: "Great depth. Add how you'd return 429s with Retry-After headers.",
  },
];

function useTyped(text, active, speed = 22) {
  const [out, setOut] = useState("");
  useEffect(() => {
    if (!active) return;
    setOut("");
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setOut(text.slice(0, i));
      if (i >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, active, speed]);
  return out;
}

export default function InterviewPreview() {
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState(0); // 0 question, 1 answering, 2 feedback
  const item = SCRIPT[idx];

  useEffect(() => {
    const timings = [2600, 4200, 3800];
    const id = setTimeout(() => {
      if (phase < 2) setPhase(phase + 1);
      else {
        setPhase(0);
        setIdx((i) => (i + 1) % SCRIPT.length);
      }
    }, timings[phase]);
    return () => clearTimeout(id);
  }, [phase]);

  const question = useTyped(item.q, true, 24);
  const answer = useTyped(item.a, phase >= 1, 20);

  return (
    <div className="relative rounded-[28px] bg-white dark:bg-[#111a3d] text-slate-900 dark:text-white shadow-[0_40px_80px_-30px_rgba(13,22,56,0.55)] overflow-hidden text-left">
      {/* Session bar */}
      <div className="flex items-center gap-2 px-5 h-12">
        <div className="flex items-center gap-2 text-[13px] text-slate-600 dark:text-slate-300 font-medium truncate">
          <LogoMark size={16} />
          <AnimatePresence mode="wait">
            <motion.span
              key={item.role}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25 }}
            >
              Mock interview · {item.role}
            </motion.span>
          </AnimatePresence>
        </div>
        <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400">
          <span className="relative flex w-1.5 h-1.5">
            <span className="absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75 animate-ping" />
            <span className="relative inline-flex w-1.5 h-1.5 rounded-full bg-red-500" />
          </span>
          Live
        </span>
      </div>

      <div className="flex flex-col gap-4 px-3 pb-4">
        {/* Camera tile */}
        <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-[#ffd6ba]">
          <RoomScene candidate />
          {/* Voice waveform */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2 rounded-full bg-[#0d1638]/90 px-3.5 py-2">
            <Mic className={`w-3.5 h-3.5 ${phase === 1 ? "text-red-400" : "text-slate-400"}`} />
            <div className="flex items-center gap-[3px] h-4 flex-1">
              {Array.from({ length: 22 }).map((_, i) => (
                <span
                  key={i}
                  className={`w-[3px] rounded-full bg-[#ffd6ba] origin-center transition-transform duration-300 ${phase === 1 ? "animate-wave" : ""}`}
                  style={{
                    height: "100%",
                    animationDelay: `${(i % 7) * 0.11}s`,
                    transform: phase === 1 ? undefined : "scaleY(0.2)",
                  }}
                />
              ))}
            </div>
            <span className="text-xs text-white tabular-nums">{phase === 1 ? "Listening" : "Mic ready"}</span>
          </div>
        </div>

        {/* Q&A column */}
        <div className="flex flex-col gap-4 min-w-0 px-2">
          <div>
            <div className="text-[13px] font-semibold text-[#1736c9] dark:text-[#9db8fb] mb-1">
              Question {idx + 3} of 10
            </div>
            <p className="text-lg font-semibold leading-snug min-h-[2.75em]">
              <span className={question.length < item.q.length ? "caret" : ""}>{question}</span>
            </p>
          </div>

          <div className="">
            <div className="text-[13px] font-medium text-slate-500 dark:text-slate-400 mb-1">Your answer · live transcript</div>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed min-h-[4.9em] sm:min-h-[3.25em]">
              {phase >= 1 ? (
                <span className={phase === 1 ? "caret" : ""}>{answer}</span>
              ) : (
                <span className="text-slate-500 dark:text-slate-400">Waiting for you to speak…</span>
              )}
            </p>
          </div>

          <div className="relative min-h-[84px]">
            {phase < 2 && (
              <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-slate-100 dark:bg-white/5 px-4 text-center text-sm text-slate-600 dark:text-slate-300">
                Your score and tips appear here
              </div>
            )}
            <AnimatePresence>
              {phase === 2 && (
                <motion.div
                  key={`fb-${idx}`}
                  initial={{ opacity: 0, y: 14, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ type: "spring", stiffness: 260, damping: 22 }}
                  className="flex items-start gap-3 rounded-2xl bg-[#dbe6ff] dark:bg-[#1f2c66] p-3.5"
                >
                  <div className="flex flex-col items-center justify-center w-14 shrink-0">
                    <span className="text-xl font-black text-[#1736c9] dark:text-white leading-none tabular-nums">
                      {item.rating}
                      <span className="text-xs font-semibold opacity-70">/10</span>
                    </span>
                    <div className="flex mt-1">
                      {[0, 1, 2, 3, 4].map((s) => (
                        <Star
                          key={s}
                          className={`w-2.5 h-2.5 ${s < Math.round(item.rating / 2) ? "text-[#1736c9] fill-[#1736c9] dark:text-[#ffd6ba] dark:fill-[#ffd6ba]" : "text-slate-300 dark:text-slate-600"}`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-[13px] font-semibold text-[#1736c9] dark:text-[#9db8fb] mb-0.5">
                      <Sparkles className="w-3 h-3" /> AI feedback
                    </div>
                    <p className="text-sm text-[#0d1638] dark:text-white/90 leading-relaxed">{item.tip}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

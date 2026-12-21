import React from "react";
import Link from "next/link";
import { ArrowRight, Briefcase, Check, Mic, Video } from "lucide-react";

import Header from "./dashboard/_components/Header";
import Footer from "./dashboard/_components/Footer";
import InterviewPreview from "@/components/landing/InterviewPreview";
import { Silk } from "@/components/landing/Scene";
import { LogoMark, jakarta } from "@/components/Logo";
import { Reveal } from "@/components/motion";

const HIGHLIGHTS = ["No credit card required", "Works in Chrome & Edge", "Recording is optional"];

const NEEDS = [
  { icon: Briefcase, title: "A job title", desc: "Any role, with your tech stack and experience" },
  { icon: Mic, title: "A microphone", desc: "You answer out loud, like the real thing" },
  { icon: Video, title: "A camera, if you like", desc: "Record yourself and watch your progress" },
];

const ROLE = ["Senior React Developer", "Next.js · TypeScript", "5 yrs"];

const SAMPLE_QUESTIONS = [
  { kind: "Technical", q: "When would you choose a server component over a client one?" },
  { kind: "System design", q: "How would you structure a design system shared by four teams?" },
  { kind: "Behavioural", q: "Tell me about a time you pushed back on a deadline." },
];

const SCORES = [5, 6, 6, 7, 8, 9];

const PRIVACY = [
  { label: "Camera", value: "Optional" },
  { label: "Audio", value: "Transcribed live" },
  { label: "Video", value: "Private to you" },
];

const STEPS = [
  {
    title: "Create an interview",
    desc: "Tell us the role, stack and experience. Questions are ready in seconds.",
    block: "bg-[var(--ice)] text-[color:var(--ink)] lg:min-h-[260px]",
  },
  {
    title: "Practise out loud",
    desc: "Answer each question by speaking, with live transcription and your webcam on.",
    block: "bg-[#6f92ff] text-[#0d1638] lg:min-h-[330px]",
  },
  {
    title: "Review and improve",
    desc: "Read your ratings and tips, then retake the interview to track progress.",
    block: "bg-[var(--cobalt)] text-white lg:min-h-[400px]",
  },
];

const heading = `${jakarta.className} tracking-[-0.035em] leading-[1.06] text-balance`;

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current";

function PrimaryLink({ children }) {
  return (
    <Link
      href="/dashboard"
      className={`group inline-flex items-center justify-center gap-2 h-14 px-8 rounded-full bg-[#0d1638] text-white dark:bg-white dark:text-[#0d1638] font-semibold transition-transform duration-200 hover:-translate-y-0.5 ${focusRing}`}
    >
      {children}
      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
    </Link>
  );
}

function FeatureCard({ title, desc, className = "", children }) {
  return (
    <Reveal className={`rounded-[28px] p-7 sm:p-9 flex flex-col overflow-hidden ${className}`}>
      <h3 className={`${heading} text-2xl sm:text-[1.75rem]`}>{title}</h3>
      <p className="mt-3 leading-relaxed opacity-85 max-w-md">{desc}</p>
      <div className="mt-auto pt-8">{children}</div>
    </Reveal>
  );
}

export default function Home() {
  return (
    <div className="landing min-h-screen flex flex-col bg-background text-[color:var(--ink)] relative overflow-x-clip">
      <Header />

      {/* Hero: sits behind the transparent header */}
      <section className="landing-sky relative isolate overflow-hidden -mt-16 pt-16">
        <Silk className="-z-10 h-[42%] lg:h-full" />

        <div className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-14 pb-20 lg:pt-16 lg:pb-28 grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] gap-14 lg:gap-12 items-start">
          <div className="xl:pt-10">
            <h1 className={`${heading} text-[2.6rem] sm:text-6xl xl:text-[4.25rem]`}>
              Ace your next interview with personalised AI feedback
            </h1>
            <p className="mt-6 text-lg sm:text-xl leading-relaxed max-w-xl text-[color:var(--ink-soft)]">
              Realistic technical and behavioural mock interviews tailored to your target job, tech stack and
              experience level.
            </p>
            <div className="mt-9 flex flex-col sm:flex-row gap-3">
              <PrimaryLink>Get started free</PrimaryLink>
              <a
                href="#how-it-works"
                className={`inline-flex items-center justify-center h-14 px-8 rounded-full bg-[#dbe6ff] hover:bg-[#c8d8ff] dark:bg-white/10 dark:hover:bg-white/20 font-semibold transition-colors ${focusRing}`}
              >
                How it works
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
              {HIGHLIGHTS.map((h) => (
                <li key={h} className="flex items-center gap-1.5">
                  <Check className="w-4 h-4 flex-shrink-0" />
                  {h}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative w-full max-w-[520px] mx-auto lg:mr-0">
            <InterviewPreview />
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 py-20 sm:py-28 w-full">
        <Reveal className="max-w-2xl mb-12">
          <h2 className={`${heading} text-4xl sm:text-5xl`}>Everything you need to walk in confident</h2>
          <p className="mt-4 text-lg leading-relaxed text-[color:var(--ink-soft)]">
            Built to make practice feel like the real thing, then tell you exactly what to fix.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <FeatureCard
            className="lg:col-span-3 bg-[var(--peach)] text-[#0d1638]"
            title="Questions built for your exact role"
            desc="Enter a job title, tech stack and years of experience. The AI writes a fresh question set for that role, not a generic question bank."
          >
            <div className="flex flex-wrap gap-2 mb-4">
              {ROLE.map((c) => (
                <span key={c} className="px-3.5 py-1.5 rounded-full text-sm font-semibold bg-[#0d1638] text-white">
                  {c}
                </span>
              ))}
            </div>
            <ul className="rounded-2xl bg-white/75 divide-y divide-[#0d1638]/10">
              {SAMPLE_QUESTIONS.map((s) => (
                <li key={s.kind} className="px-5 py-3.5 sm:flex sm:gap-4">
                  <span className="block sm:w-28 shrink-0 text-sm font-semibold text-[#1736c9]">{s.kind}</span>
                  <span className="text-[15px] leading-snug">{s.q}</span>
                </li>
              ))}
            </ul>
          </FeatureCard>

          <FeatureCard
            className="lg:col-span-2 bg-[var(--navy)] text-white"
            title="Answer out loud"
            desc="Speak naturally with your webcam on and see a live transcript as you talk."
          >
            <div aria-hidden="true" className="flex items-center gap-1 h-28">
              {Array.from({ length: 30 }).map((_, i) => (
                <span
                  key={i}
                  className="flex-1 rounded-full bg-[#ffd6ba] animate-wave"
                  style={{ height: `${25 + ((i * 37) % 75)}%`, animationDelay: `${(i % 9) * 0.1}s` }}
                />
              ))}
            </div>
            <p className="mt-5 text-[15px] leading-snug text-white/85">
              “I&apos;d virtualize the list so only visible rows mount…”
            </p>
          </FeatureCard>

          <FeatureCard
            className="lg:col-span-2 bg-[var(--ice)]"
            title="A score for every answer"
            desc="Each answer gets a 1–10 rating, a model answer and specific tips to improve."
          >
            <div
              role="img"
              aria-label="Example ratings for six answers, rising from 5 to 9 out of 10"
              className="flex items-end gap-2 h-44"
            >
              {SCORES.map((v, i) => (
                <span
                  key={i}
                  className={`flex-1 rounded-xl pt-2 text-center font-bold text-white ${
                    i === SCORES.length - 1 ? "bg-[#1736c9] dark:bg-[#f2b990] dark:text-[#0d1638]" : "bg-[#4468ee]"
                  }`}
                  style={{ height: `${v * 11}%` }}
                >
                  {v}
                </span>
              ))}
            </div>
          </FeatureCard>

          <FeatureCard
            className="relative isolate lg:col-span-3 bg-[var(--cobalt)] text-white"
            title="Private by default"
            desc="Record your answers on video to watch them back, or keep the camera off. Videos are stored privately in your account, and you can delete them at any time."
          >
            <LogoMark size={200} variant="light" className="hidden sm:block absolute -z-10 -right-12 -top-12" />
            <dl className="grid sm:grid-cols-3 gap-x-6 gap-y-5">
              {PRIVACY.map((p) => (
                <div key={p.label} className="border-t border-white/30 pt-4">
                  <dt className="text-sm text-white/75">{p.label}</dt>
                  <dd className="mt-1 text-lg font-semibold">{p.value}</dd>
                </div>
              ))}
            </dl>
          </FeatureCard>
        </div>
      </section>

      {/* How it works: three steps that climb */}
      <section id="how-it-works" className="scroll-mt-20 max-w-[1240px] mx-auto px-5 sm:px-8 pb-24 sm:pb-32 w-full">
        <Reveal>
          <h2 className={`${heading} text-4xl sm:text-5xl max-w-xl lg:mb-[-40px]`}>
            From zero to <span className="whitespace-nowrap">interview-ready</span> in three steps
          </h2>
        </Reveal>
        <ol className="mt-10 lg:mt-0 grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-0 lg:items-end">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className={`rounded-3xl lg:rounded-none p-7 sm:p-9 flex flex-col ${s.block} ${
                i === 0 ? "lg:rounded-l-3xl" : "lg:rounded-tl-3xl"
              } ${i === 2 ? "lg:rounded-r-3xl" : ""}`}
            >
              <span className={`${jakarta.className} text-6xl leading-none tracking-[-0.04em]`}>{i + 1}</span>
              <div className="mt-8 lg:mt-auto lg:pt-8">
                <h3 className={`${heading} text-2xl`}>{s.title}</h3>
                <p className="mt-2 leading-relaxed opacity-90 max-w-xs">{s.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Final call to action */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 pb-20 sm:pb-24 w-full">
        <div className="relative isolate overflow-hidden rounded-[28px] bg-[var(--navy)] text-white grid lg:grid-cols-2 gap-10 items-center p-7 sm:p-12">
          <div aria-hidden="true" className="absolute -z-10 inset-x-0 bottom-0 h-1/2 lg:inset-y-0 lg:left-1/2 lg:h-full lg:[mask-image:linear-gradient(90deg,transparent,#000_35%)]">
            <Silk className="h-full" />
          </div>
          <div>
            <h2 className={`${heading} text-4xl sm:text-5xl`}>Your next interview starts here</h2>
            <p className="mt-4 mb-7 text-lg leading-relaxed text-white/85 max-w-md">
              Create your first mock interview in under a minute. It&apos;s free.
            </p>
            <Link
              href="/dashboard"
              className={`group inline-flex items-center justify-center gap-2 h-14 px-8 rounded-full bg-white text-[#0d1638] font-semibold transition-transform duration-200 hover:-translate-y-0.5 ${focusRing}`}
            >
              Start practising
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <div className="w-full lg:max-w-md lg:ml-auto rounded-3xl bg-white text-[#0d1638] p-6 sm:p-7">
            <h3 className="text-lg font-semibold">All you need</h3>
            <ul className="mt-4 flex flex-col gap-4">
              {NEEDS.map((n) => (
                <li key={n.title} className="flex items-start gap-3.5">
                  <n.icon className="w-5 h-5 mt-0.5 shrink-0 text-[#1736c9]" />
                  <div>
                    <p className="font-semibold leading-snug">{n.title}</p>
                    <p className="text-[15px] leading-snug text-[#3a4670]">{n.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

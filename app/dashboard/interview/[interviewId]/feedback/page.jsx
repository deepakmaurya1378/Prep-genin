"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { ArrowRight, RotateCcw, Video, VideoOff } from 'lucide-react';
import { UserAnswer } from '@/utils/schema';
import { db } from '@/utils/db';
import { groupByQuestion } from '@/utils/answers';
import { listAttempts } from '@/utils/videoStore';
import { listCloudAttempts } from '@/utils/cloudVideos';
import RobotLoader from '@/components/RobotLoader';
import AnswerVideo from '@/components/AnswerVideo';
import { card, chip, primary, secondary } from '@/components/interviewStyles';

const verdict = (score) => {
  if (score >= 8) return 'Excellent work. Keep it sharp.';
  if (score >= 6) return 'Good. A few details will lift it further.';
  if (score >= 4) return 'A fair start. Use the tips and try again.';
  return 'Plenty of room to grow. Start with the tips.';
};

/** How many recordings a question has, counting one saved in both places once. */
async function countVideos(interviewId, question) {
  const [local, cloud] = await Promise.all([
    listAttempts(interviewId, question).catch(() => []),
    listCloudAttempts(interviewId, question).then((r) => r.videos).catch(() => []),
  ]);
  return new Set([...local, ...cloud].map((v) => v.createdAt)).size;
}

function Message({ title, children, action }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center px-4">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="max-w-md leading-relaxed text-slate-400">{children}</p>
      {action}
    </div>
  );
}

const TABS = ['Tips', 'Your answer', 'Model answer'];

function Feedback({ params }) {
  const interviewId = React.use(params)?.interviewId;
  const [answers, setAnswers] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [active, setActive] = useState(0);
  const [tab, setTab] = useState(TABS[0]);
  const [videoCounts, setVideoCounts] = useState({}); // question -> number of recordings

  const load = async () => {
    setStatus('loading');
    try {
      const rows = await db
        .select()
        .from(UserAnswer)
        .where(eq(UserAnswer.mockIdRef, interviewId))
        .orderBy(UserAnswer.id);
      // One entry per question: the latest attempt, with the older ones attached
      const list = groupByQuestion(rows).map((attempts) => ({
        ...attempts[attempts.length - 1],
        earlier: attempts.slice(0, -1),
      }));
      setAnswers(list);
      setStatus('ready');
      const counts = await Promise.all(list.map(async (a) => [a.question, await countVideos(interviewId, a.question)]));
      setVideoCounts(Object.fromEntries(counts));
    } catch (err) {
      console.error('Could not load feedback:', err);
      setStatus('error');
    }
  };

  useEffect(() => {
    if (interviewId) load();
  }, [interviewId]);

  if (status === 'loading') {
    return (
      <div className="py-16 flex flex-col items-center justify-center">
        <RobotLoader scene="feedback" size="lg" />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <Message title="Your feedback didn't load" action={<button type="button" onClick={load} className={primary}>Try again</button>}>
        Your answers are safe. Check your internet connection and try again.
      </Message>
    );
  }

  if (!answers.length) {
    return (
      <Message
        title="No answers yet"
        action={<Link href={`/dashboard/interview/${interviewId}`} className={primary}>Start this interview</Link>}
      >
        Answer at least one question and your scores, tips and videos will appear here.
      </Message>
    );
  }

  const average = answers.reduce((sum, a) => sum + (parseFloat(a.rating) || 0), 0) / answers.length;
  const totalVideos = Object.values(videoCounts).reduce((a, b) => a + b, 0);
  const item = answers[active];

  return (
    <>
      <header className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Average score <span className="tabular-nums">{average.toFixed(1)}/10</span>
          </h1>
          <p className="text-sm text-slate-400">
            {verdict(average)} {answers.length} {answers.length === 1 ? 'question' : 'questions'} answered
            {totalVideos > 0 && `, ${totalVideos} ${totalVideos === 1 ? 'video' : 'videos'} saved`}.
          </p>
        </div>
        {/* Pick a question. A camera icon marks the ones with a recording. */}
        <nav aria-label="Answered questions" className="w-full sm:w-auto grid grid-cols-5 sm:flex sm:flex-wrap gap-1.5">
          {answers.map((a, i) => {
            const hasVideo = videoCounts[a.question] > 0;
            return (
              <button
                key={a.id}
                type="button"
                aria-current={i === active ? 'true' : undefined}
                aria-label={`Question ${i + 1}, ${a.rating} out of 10${hasVideo ? ', has video' : ''}`}
                onClick={() => setActive(i)}
                className={`h-11 sm:h-9 px-2.5 inline-flex items-center justify-center gap-1.5 ${chip(i === active)}`}
              >
                Q{i + 1} {hasVideo && <Video className="w-4 h-4" />}
              </button>
            );
          })}
        </nav>
      </header>

      <div className="flex-1 min-h-0 lg:max-h-[760px] grid grid-cols-1 lg:grid-cols-5 lg:grid-rows-[minmax(0,1fr)] gap-4">
        <section aria-label="Your recording" className={`${card} lg:col-span-3 min-h-0 p-4 flex flex-col`}>
          <h2 className="mb-3 shrink-0 text-lg font-semibold tracking-tight leading-snug break-words lg:max-h-[20vh] lg:overflow-y-auto">{item.question}</h2>
          <AnswerVideo
            key={item.question}
            interviewId={interviewId}
            question={item.question}
            name={`answer-${active + 1}`}
            onCount={(n) => setVideoCounts((c) => (c[item.question] === n ? c : { ...c, [item.question]: n }))}
            empty={
              <div className="flex-1 min-h-[200px] rounded-xl border border-white/[0.06] bg-[#0a0e18] flex flex-col items-center justify-center gap-1 p-6 text-center">
                <VideoOff className="w-8 h-8 mb-2 text-slate-400" strokeWidth={1.5} />
                <p className="font-medium">No video for this answer</p>
                <p className="text-sm text-slate-400 max-w-sm">
                  Turn on “Record video of my answers” when you practise, and the recording will appear here.
                </p>
              </div>
            }
          />
        </section>

        <div className="lg:col-span-2 min-h-0 flex flex-col gap-4">
          <section aria-label="Feedback" className={`${card} flex-1 min-h-0 p-4 sm:px-5 flex flex-col`}>
            <div className="flex flex-wrap gap-1.5 shrink-0">
              {TABS.map((t) => (
                <button key={t} type="button" aria-pressed={t === tab} onClick={() => setTab(t)} className={`h-11 lg:h-9 px-3 ${chip(t === tab)}`}>{t}</button>
              ))}
            </div>
            <div key={item.question + tab} className="mt-4 flex-1 min-h-0 lg:overflow-y-auto text-[15px] leading-relaxed text-slate-300">
              {tab === 'Tips' && (
                <>
                  <p className="text-3xl font-semibold tracking-tight tabular-nums text-slate-100">
                    {item.rating}<span className="text-base font-medium text-slate-400">/10</span>
                  </p>
                  <h3 className="mt-3 font-medium text-slate-100">How to improve</h3>
                  <p className="mt-1">{item.feedback}</p>
                </>
              )}
              {tab === 'Your answer' && (
                <>
                  <p>{item.userAns || 'No answer recorded'}</p>
                  {item.earlier.length > 0 && (
                    <details className="mt-4 pt-3 border-t border-white/[0.08]">
                      <summary className="cursor-pointer font-medium text-slate-100">Earlier answers ({item.earlier.length})</summary>
                      <ol className="divide-y divide-white/[0.08]">
                        {item.earlier.map((old, n) => (
                          <li key={old.id} className="py-3">
                            <p className="flex flex-wrap justify-between gap-x-3 font-medium text-slate-100">
                              <span>Attempt {n + 1} · {old.createdAt}</span>
                              <span className="tabular-nums">{old.rating}/10</span>
                            </p>
                            <p className="mt-1">{old.userAns}</p>
                            <p className="mt-1 text-slate-400">Tips: {old.feedback}</p>
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                </>
              )}
              {tab === 'Model answer' && <p>{item.correctAns}</p>}
            </div>
          </section>
          <div className="shrink-0 flex gap-3">
            <Link href={`/dashboard/interview/${interviewId}`} className={`${secondary} flex-1`}><RotateCcw className="w-4 h-4" /> Practise again</Link>
            {active < answers.length - 1 && (
              <button type="button" onClick={() => setActive(active + 1)} className={`${secondary} flex-1`}>
                Next answer <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default Feedback;

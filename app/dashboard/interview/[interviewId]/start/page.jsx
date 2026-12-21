"use client";
import { db } from '@/utils/db';
import { MockInterview } from '@/utils/schema';
import { eq } from 'drizzle-orm';
import React, { useEffect, useState } from 'react';
import QuestionSection from './_components/QuestionSection';
import RecordAnswerSection from './_components/RecordAnswerSection';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import RobotLoader from '@/components/RobotLoader';
import { card, chip, primary, secondary } from '@/components/interviewStyles';

function StartInterview({ params }) {
  const [interviewData, setInterviewData] = useState(null);
  const [mockInterviewQuestion, setMockInterviewQuestion] = useState(null);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [busy, setBusy] = useState(false); // recording or scoring: moving on now would lose the answer
  const [result, setResult] = useState(null); // score of the answer just given
  const [answeredQuestions, setAnsweredQuestions] = useState(new Set());

  const interviewId = React.use(params)?.interviewId;

  useEffect(() => {
    GetInterviewDetails();
  }, []);

  const GetInterviewDetails = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await db.select().from(MockInterview).where(eq(MockInterview.mockId, interviewId));
      const parsed = JSON.parse(result[0].jsonMockResp);
      // The AI response is normally a bare array, but defensively unwrap it
      // if it ever comes back as an object wrapping the array (e.g. {questions: [...]})
      const questions = Array.isArray(parsed)
        ? parsed
        : Object.values(parsed).find((value) => Array.isArray(value));

      if (!Array.isArray(questions) || questions.length === 0) {
        throw new Error('Interview questions are missing or invalid.');
      }

      setMockInterviewQuestion(questions);
      setInterviewData(result[0]);
    } catch (err) {
      console.error('Error fetching interview:', err);
      setLoadError('We could not load this interview\'s questions. Please try creating a new mock interview.');
    }
    setLoading(false);
  };

  const totalQuestions = mockInterviewQuestion?.length || 0;
  const isLast = activeQuestionIndex === totalQuestions - 1;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <RobotLoader scene="setup" size="lg" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-5 text-center px-4">
        <p className="text-lg font-medium max-w-md">{loadError}</p>
        <Link href="/dashboard" className={primary}>Back to Dashboard</Link>
      </div>
    );
  }

  const question = mockInterviewQuestion[activeQuestionIndex]?.question;

  return (
    <>
      <header className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h1 className="text-xl font-semibold tracking-tight">Question {activeQuestionIndex + 1} of {totalQuestions}</h1>
          <p className="text-sm text-slate-400">
            <span className="capitalize">{interviewData?.jobPosition}</span> · {interviewData?.jobExperience} yrs
          </p>
        </div>
        {/* Progress and navigation in one */}
        <nav aria-label="Questions" className="w-full sm:w-auto grid grid-cols-5 sm:flex sm:flex-wrap gap-1.5">
          {mockInterviewQuestion.map((_, i) => {
            const current = i === activeQuestionIndex;
            const done = answeredQuestions.has(i);
            return (
              <button
                key={i}
                type="button"
                disabled={busy && !current}
                aria-current={current ? 'step' : undefined}
                aria-label={`Question ${i + 1}${done ? ', answered' : ''}`}
                onClick={() => setActiveQuestionIndex(i)}
                className={`h-11 sm:h-9 sm:min-w-9 px-2 inline-flex items-center justify-center gap-1 tabular-nums ${chip(current)}`}
              >
                {done && <Check className={`w-3.5 h-3.5 ${current ? '' : 'text-emerald-400'}`} strokeWidth={3} />}
                {i + 1}
              </button>
            );
          })}
        </nav>
      </header>

      <div className="flex-1 min-h-0 lg:max-h-[760px] grid grid-cols-1 lg:grid-cols-5 lg:grid-rows-[minmax(0,1fr)] gap-4">
        <div className="lg:col-span-3 min-h-0 order-2 lg:order-1">
          <RecordAnswerSection
            mockInterviewQuestion={mockInterviewQuestion}
            activeQuestionIndex={activeQuestionIndex}
            interviewData={interviewData}
            onBusyChange={setBusy}
            onResult={setResult}
            onAnswerSaved={() => setAnsweredQuestions(prev => new Set([...prev, activeQuestionIndex]))}
          />
        </div>

        {/* On phones the question comes first and the buttons last */}
        <div className="contents lg:flex lg:flex-col lg:col-span-2 lg:order-2 min-h-0 gap-4">
          <div className="order-1 lg:contents">
            <QuestionSection question={question} quiet={busy} />
          </div>
          <section role="status" className={`${card} order-3 flex-1 min-h-0 lg:overflow-y-auto p-4 sm:px-5`}>
            {result ? (
              <>
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-medium">How to improve</h3>
                  <p className="text-2xl leading-none font-semibold tracking-tight tabular-nums">
                    {result.rating}<span className="text-base font-medium text-slate-400">/10</span>
                  </p>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{result.feedback}</p>
              </>
            ) : (
              <>
                <h3 className="font-medium">Your score and tips</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-slate-400">{process.env.NEXT_PUBLIC_QUESTION_NOTE}</p>
              </>
            )}
          </section>
          <div className="order-4 shrink-0">
            <div className="flex gap-3">
              <button
                type="button"
                disabled={busy || activeQuestionIndex === 0}
                onClick={() => setActiveQuestionIndex(activeQuestionIndex - 1)}
                className={secondary}
              >
                <ArrowLeft className="w-4 h-4" /> Previous
              </button>
              {!isLast ? (
                <button type="button" disabled={busy} onClick={() => setActiveQuestionIndex(activeQuestionIndex + 1)} className={`${secondary} flex-1`}>
                  Next question <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <Link
                  href={`/dashboard/interview/${interviewData?.mockId}/feedback`}
                  aria-disabled={busy}
                  onClick={(e) => busy && e.preventDefault()}
                  className={`${primary} flex-1 ${busy ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  Finish and see results <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
            {busy && <p className="mt-2 text-sm text-slate-400">You can move on once this answer is scored.</p>}
          </div>
        </div>
      </div>
    </>
  );
}

export default StartInterview;

import { localDate, signedIn, text } from "@/lib/api";
import { listAnswers, scoreAnswer } from "@/lib/interviews";

export const maxDuration = 60; // scoring waits for the AI

export const GET = signedIn(({ emails, interviewId }) => listAnswers(emails, interviewId));

export const POST = signedIn(({ emails, interviewId, body }) =>
  scoreAnswer(emails, interviewId, {
    questionIndex: Number.isSafeInteger(body?.questionIndex) ? body.questionIndex : -1,
    answer: text(body?.answer, "Answer", 20000),
    date: localDate(body?.date),
  })
);

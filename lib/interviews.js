import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { db } from "@/utils/db";
import { MockInterview, UserAnswer } from "@/utils/schema";
import { parseQuestions } from "@/utils/questions";
import { askForJson, PublicError } from "@/lib/groq";

// Every function takes the signed-in user's verified emails and only touches interviews they own.

const owned = (emails, interviewId) => and(eq(MockInterview.mockId, interviewId), inArray(MockInterview.createdBy, emails));

export const listInterviews = (emails) =>
  db
    .select({
      mockId: MockInterview.mockId,
      jobPosition: MockInterview.jobPosition,
      jobExperience: MockInterview.jobExperience,
      createdAt: MockInterview.createdAt,
    })
    .from(MockInterview)
    .where(inArray(MockInterview.createdBy, emails))
    .orderBy(desc(MockInterview.id));

export async function getInterview(emails, interviewId) {
  const [interview] = await db
    .select({
      mockId: MockInterview.mockId,
      jsonMockResp: MockInterview.jsonMockResp,
      jobPosition: MockInterview.jobPosition,
      jobDesc: MockInterview.jobDesc,
      jobExperience: MockInterview.jobExperience,
      createdAt: MockInterview.createdAt,
    })
    .from(MockInterview)
    .where(owned(emails, interviewId));
  if (!interview) throw new PublicError("Interview not found.", 404);
  return interview;
}

export async function createInterview(emails, { jobPosition, jobDesc, jobExperience, date }) {
  const count = Number(process.env.NEXT_PUBLIC_INTERVIEW_QUESTIONS_COUNT) || 5;
  const questions = parseQuestions(
    await askForJson(
      `Job Position: ${jobPosition}, Job Description/Tech Stack: ${jobDesc}, Years of Experience: ${jobExperience}. Generate exactly ${count} interview questions with detailed answers in a JSON array. Each item must have 'question' and 'answer' fields. Return only valid JSON array, no extra text.`
    )
  ).filter((q) => q && typeof q.question === "string" && q.question.trim());
  if (!questions.length) throw new PublicError("The AI did not return any questions. Please try again.", 502);

  const mockId = uuid();
  await db.insert(MockInterview).values({
    mockId,
    jsonMockResp: JSON.stringify(questions),
    jobPosition,
    jobDesc,
    jobExperience,
    createdBy: emails[0],
    createdAt: date.replace(/-/g, "_"),
  });
  return { mockId };
}

export async function deleteInterview(emails, interviewId) {
  await getInterview(emails, interviewId); // 404 unless it's theirs
  await db.delete(UserAnswer).where(eq(UserAnswer.mockIdRef, interviewId));
  await db.delete(MockInterview).where(owned(emails, interviewId));
}

export async function listAnswers(emails, interviewId) {
  await getInterview(emails, interviewId);
  return db
    .select({
      id: UserAnswer.id,
      question: UserAnswer.question,
      correctAns: UserAnswer.correctAns,
      userAns: UserAnswer.userAns,
      feedback: UserAnswer.feedback,
      rating: UserAnswer.rating,
      createdAt: UserAnswer.createdAt,
    })
    .from(UserAnswer)
    .where(eq(UserAnswer.mockIdRef, interviewId))
    .orderBy(UserAnswer.id);
}

/** Scores an answer and keeps it. Every attempt is stored, so progress can be reviewed later. */
export async function scoreAnswer(emails, interviewId, { questionIndex, answer, date }) {
  const interview = await getInterview(emails, interviewId);
  const item = parseQuestions(interview.jsonMockResp)[questionIndex];
  if (!item?.question) throw new PublicError("Question not found.", 404);

  const reply = await askForJson(`Question: ${item.question}
User Answer: ${answer}

Based on the above interview question and user answer, provide a rating (1-10) and concise feedback (3-5 lines) on how to improve. Respond ONLY with valid JSON in this exact format:
{"rating": <number 1-10>, "feedback": "<feedback text>"}`);
  const score = parseFloat(reply?.rating);
  if (!Number.isFinite(score) || !reply.feedback) throw new PublicError("The AI gave an incomplete score. Please try again.", 502);
  const rating = String(Math.round(Math.min(10, Math.max(1, score)) * 10) / 10);
  const feedback = String(reply.feedback);

  await db.insert(UserAnswer).values({
    mockIdRef: interviewId,
    question: item.question,
    correctAns: typeof item.answer === "string" ? item.answer : JSON.stringify(item.answer ?? ""),
    userAns: answer,
    feedback,
    rating,
    userEmail: emails[0],
    createdAt: date,
  });
  return { rating, feedback };
}

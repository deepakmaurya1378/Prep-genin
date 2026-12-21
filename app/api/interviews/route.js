import { localDate, signedIn, text } from "@/lib/api";
import { createInterview, listInterviews } from "@/lib/interviews";

export const maxDuration = 60; // writing the questions can take a while

export const GET = signedIn(({ emails }) => listInterviews(emails));

export const POST = signedIn(({ emails, body }) =>
  createInterview(emails, {
    jobPosition: text(body?.jobPosition, "Job role", 200),
    jobDesc: text(body?.jobDesc, "Tech stack", 5000),
    jobExperience: text(body?.jobExperience, "Experience", 10),
    date: localDate(body?.date),
  })
);

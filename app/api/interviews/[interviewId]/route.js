import { signedIn } from "@/lib/api";
import { deleteInterview, getInterview } from "@/lib/interviews";

export const GET = signedIn(({ emails, interviewId }) => getInterview(emails, interviewId));
export const DELETE = signedIn(({ emails, interviewId }) => deleteInterview(emails, interviewId));

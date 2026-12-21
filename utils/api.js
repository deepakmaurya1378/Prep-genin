import moment from "moment";

/** Calls our own server. Errors carry the server's message and `status`. */
export async function request(method, url, body) {
  const res = await fetch(url, {
    method,
    ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  if (!res.ok) {
    const { error } = await res.json().catch(() => ({}));
    throw Object.assign(new Error(error || "Something went wrong. Please try again."), { status: res.status });
  }
  return res.json();
}

const base = "/api/interviews";
const one = (interviewId) => `${base}/${encodeURIComponent(interviewId)}`;
const today = () => moment().format("DD-MM-YYYY");

export const fetchInterviews = () => request("GET", base);
export const createInterview = (details) => request("POST", base, { ...details, date: today() });
export const fetchInterview = (interviewId) => request("GET", one(interviewId));
export const deleteInterview = (interviewId) => request("DELETE", one(interviewId));
export const fetchAnswers = (interviewId) => request("GET", `${one(interviewId)}/answers`);
export const submitAnswer = (interviewId, questionIndex, answer) =>
  request("POST", `${one(interviewId)}/answers`, { questionIndex, answer, date: today() });

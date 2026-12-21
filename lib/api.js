import "server-only";
import { currentUser } from "@clerk/nextjs/server";
import { PublicError } from "@/lib/groq";

const reply = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

/** Verified emails only, primary first: interviews belong to an email, so an unproven one must not count. */
function verifiedEmails(user) {
  return user.emailAddresses
    .filter((e) => e.verification?.status === "verified")
    .sort((a, b) => (b.id === user.primaryEmailAddressId) - (a.id === user.primaryEmailAddressId))
    .map((e) => e.emailAddress);
}

/** Wraps an API route: requires sign-in and turns errors into safe JSON replies. */
export const signedIn = (action) => async (req, context) => {
  try {
    const user = await currentUser();
    if (!user) return reply({ error: "Please sign in." }, 401);
    const emails = verifiedEmails(user);
    if (!emails.length) return reply({ error: "Please verify your email address first." }, 403);
    const { interviewId } = (await context?.params) || {};
    const body = req.method === "POST" ? await req.json().catch(() => null) : null;
    return reply((await action({ emails, interviewId, body })) ?? { ok: true });
  } catch (err) {
    if (err instanceof PublicError) return reply({ error: err.message }, err.status);
    console.error(`${req.method} ${new URL(req.url).pathname} failed:`, err);
    return reply({ error: "Something went wrong. Please try again." }, 500);
  }
};

/** Trimmed text of a sensible length, or a 400 error. */
export function text(value, name, max) {
  const clean = typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
  if (!clean) throw new PublicError(`${name} is missing.`, 400);
  if (clean.length > max) throw new PublicError(`${name} is too long.`, 400);
  return clean;
}

/** The visitor's local date as DD-MM-YYYY, because the server runs in another time zone. */
export function localDate(value) {
  if (!/^\d{2}-\d{2}-\d{4}$/.test(value)) throw new PublicError("Date is missing.", 400);
  return value;
}

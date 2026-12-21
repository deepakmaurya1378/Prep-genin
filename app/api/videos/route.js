import { auth } from "@clerk/nextjs/server";
import { deleteInterviewVideos, deleteVideo, isConfigured, listVideos, signUpload, videoId } from "@/lib/cloudinary";

const reply = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

const validInterview = (id) => typeof id === "string" && /^[\w-]{1,80}$/.test(id);
const validVideo = (v) =>
  validInterview(v?.interviewId) &&
  /^[a-f0-9]{16}$/.test(v.question) &&
  Number.isSafeInteger(v.createdAt) && v.createdAt > 0 &&
  (v.rating == null || /^\d{1,2}(\.\d{1,2})?$/.test(String(v.rating)));

function handler(action) {
  return async (req) => {
    const { userId } = await auth();
    if (!userId) return reply({ error: "Please sign in." }, 401);
    if (!isConfigured()) return reply({ error: "Cloud video is not set up." }, 503);
    try {
      return await action(req, userId);
    } catch (err) {
      console.error("Video storage error:", err);
      return reply({ error: "Video storage is unavailable right now." }, 502);
    }
  };
}

const readBody = (req) => req.json().catch(() => null);

export const GET = handler(async (req, userId) => {
  const interviewId = new URL(req.url).searchParams.get("interviewId");
  if (!validInterview(interviewId)) return reply({ error: "Invalid interview." }, 400);
  return reply({ videos: await listVideos(userId, interviewId) });
});

// Returns a one-off signature; the browser then sends the file directly to Cloudinary
export const POST = handler(async (req, userId) => {
  const video = await readBody(req);
  if (!validVideo(video)) return reply({ error: "Invalid video details." }, 400);
  return reply(signUpload(videoId(userId, video)));
});

// With only an interviewId, deletes every video of that interview
export const DELETE = handler(async (req, userId) => {
  const body = await readBody(req);
  if (validVideo(body)) await deleteVideo(videoId(userId, body));
  else if (validInterview(body?.interviewId) && Object.keys(body).length === 1) await deleteInterviewVideos(userId, body.interviewId);
  else return reply({ error: "Invalid video details." }, 400);
  return reply({ ok: true });
});

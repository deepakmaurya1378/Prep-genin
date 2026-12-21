// Server only: uses the Cloudinary secret. Import this from API routes, never from components.
import "server-only";
import { createHash } from "node:crypto";

const ROOT = "prepgenin";
const config = () => ({
  cloud: process.env.CLOUDINARY_CLOUD_NAME,
  key: process.env.CLOUDINARY_API_KEY,
  secret: process.env.CLOUDINARY_API_SECRET,
});

export const isConfigured = () => Object.values(config()).every(Boolean);

// Every path starts with the signed-in user's id, so nobody can reach another user's videos.
const interviewPrefix = (userId, interviewId) => `${ROOT}/${userId}/${interviewId}/`;

export const videoId = (userId, { interviewId, question, createdAt, rating }) =>
  `${interviewPrefix(userId, interviewId)}${question}/${createdAt}_${rating ?? "x"}`;

/** Fields the browser needs to upload one file straight to Cloudinary, without seeing the secret. */
export function signUpload(publicId) {
  const { cloud, key, secret } = config();
  const params = { overwrite: "false", public_id: publicId, timestamp: String(Math.floor(Date.now() / 1000)), type: "authenticated" };
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  const signature = createHash("sha1").update(toSign + secret).digest("hex");
  return { url: `https://api.cloudinary.com/v1_1/${cloud}/video/upload`, fields: { ...params, api_key: key, signature } };
}

// "authenticated" files only open through a signed link
function signedUrl({ public_id, format, version }) {
  const { cloud, secret } = config();
  const file = `${public_id}.${format}`;
  const sig = createHash("sha1").update(file + secret).digest("base64").replace(/\+/g, "-").replace(/\//g, "_").slice(0, 8);
  return `https://res.cloudinary.com/${cloud}/video/authenticated/s--${sig}--/v${version}/${file}`;
}

async function admin(method, query) {
  const { cloud, key, secret } = config();
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/resources/video/authenticated?${new URLSearchParams(query)}`, {
    method,
    headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}` },
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Cloudinary ${method} failed with status ${res.status}`);
  return res.json();
}

export async function listVideos(userId, interviewId) {
  const prefix = interviewPrefix(userId, interviewId);
  const videos = [];
  let cursor;
  do {
    const page = await admin("GET", { prefix, max_results: "500", ...(cursor && { next_cursor: cursor }) });
    for (const r of page.resources) {
      const [question, name] = r.public_id.slice(prefix.length).split("/");
      const [createdAt, rating] = (name || "").split("_");
      videos.push({ question, createdAt: Number(createdAt), rating: rating === "x" ? null : rating, format: r.format, url: signedUrl(r) });
    }
    cursor = page.next_cursor;
  } while (cursor);
  return videos;
}

export const deleteVideo = (publicId) => admin("DELETE", { "public_ids[]": publicId, invalidate: "true" });

export async function deleteInterviewVideos(userId, interviewId) {
  let partial;
  do {
    ({ partial } = await admin("DELETE", { prefix: interviewPrefix(userId, interviewId), invalidate: "true" }));
  } while (partial);
}

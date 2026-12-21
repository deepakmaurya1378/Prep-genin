// Copies answer videos to private cloud storage so they can be watched on any device.
// Everything goes through /api/videos, which only works for the signed-in user.

const MAX_BYTES = 100 * 1024 * 1024; // Cloudinary free plan limit per video
const cache = new Map(); // interviewId -> promise of { enabled, videos }

async function api(method, { query = "", body } = {}) {
  const res = await fetch(`/api/videos${query}`, {
    method,
    ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  if (!res.ok) throw Object.assign(new Error(`Video storage returned ${res.status}`), { status: res.status });
  return res.json();
}

/** Short stable id for a question, so its text never appears in a file name. */
async function questionId(question) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(question));
  return [...new Uint8Array(hash)].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const details = async (interviewId, question, { createdAt, rating }) => ({
  interviewId,
  question: await questionId(question),
  createdAt,
  rating: rating ?? null,
});

function listInterview(interviewId) {
  if (!cache.has(interviewId)) {
    const request = api("GET", { query: `?interviewId=${encodeURIComponent(interviewId)}` })
      .then(({ videos }) => ({ enabled: true, videos }))
      .catch((err) => {
        if (err.status === 503) return { enabled: false, videos: [] }; // no Cloudinary keys set
        cache.delete(interviewId);
        throw err;
      });
    cache.set(interviewId, request);
  }
  return cache.get(interviewId);
}

export async function listCloudAttempts(interviewId, question) {
  const { enabled, videos } = await listInterview(interviewId);
  const id = await questionId(question);
  return { enabled, videos: videos.filter((v) => v.question === id) };
}

export async function uploadAttempt(interviewId, question, attempt) {
  if (attempt.blob.size > MAX_BYTES) throw new Error("This video is over 100 MB, which is too large to upload.");
  const { url, fields } = await api("POST", { body: await details(interviewId, question, attempt) });
  const form = new FormData();
  Object.entries(fields).forEach(([name, value]) => form.append(name, value));
  form.append("file", attempt.blob);
  const res = await fetch(url, { method: "POST", body: form });
  if (!res.ok) throw new Error(`Upload failed with status ${res.status}`);
  cache.delete(interviewId);
}

export async function deleteCloudAttempt(interviewId, question, attempt) {
  await api("DELETE", { body: await details(interviewId, question, attempt) });
  cache.delete(interviewId);
}

export async function deleteCloudInterview(interviewId) {
  try {
    await api("DELETE", { body: { interviewId } });
  } catch (err) {
    if (err.status !== 503) throw err;
  }
  cache.delete(interviewId);
}

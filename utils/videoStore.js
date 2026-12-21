// Local copy of answer videos (IndexedDB). utils/cloudVideos.js handles the private online copy.
const DB_NAME = "prepgenin-videos";
const STORE = "answers";
const PREF_KEY = "prepgenin-record-video-2";
const OLD_PREF_KEY = "prepgenin-record-video"; // its "0" was also written by accident, so only "1" is trusted

const keyFor = (interviewId, question) => `${interviewId}::${question}`;

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(mode, action) {
  const conn = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = conn.transaction(STORE, mode);
      const req = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req?.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error); // e.g. the disk quota is full
    });
  } finally {
    conn.close();
  }
}

/** Keeps every attempt, so older answers can be compared with newer ones. */
export async function saveAttempt(interviewId, question, { blob, rating, createdAt }) {
  // Ask the browser not to clear these videos when the disk gets full
  await navigator.storage?.persist?.().catch(() => false);
  await run("readwrite", (s) => s.put({ blob, rating, createdAt }, `${keyFor(interviewId, question)}::${createdAt}`));
}

/** All attempts for one question, oldest first. */
export async function listAttempts(interviewId, question) {
  const base = keyFor(interviewId, question);
  const range = IDBKeyRange.bound(base, `${base}::\uffff`);
  const entries = await run("readonly", (s) => {
    const keys = s.getAllKeys(range);
    const values = s.getAll(range);
    return { get result() { return keys.result.map((key, i) => [key, values.result[i]]); } };
  });
  return entries
    .filter(([key]) => key === base || key.startsWith(`${base}::`))
    // The first version of this feature stored a bare Blob with no date or score
    .map(([key, v]) => (v instanceof Blob ? { key, blob: v } : { key, ...v }))
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}

export const deleteAttempt = (key) => run("readwrite", (s) => s.delete(key));

export const deleteInterviewVideos = (interviewId) =>
  run("readwrite", (s) => s.delete(IDBKeyRange.bound(`${interviewId}::`, `${interviewId}::\uffff`)));

export const getRecordPref = () => {
  try { return (localStorage.getItem(PREF_KEY) ?? localStorage.getItem(OLD_PREF_KEY)) === "1"; } catch { return false; }
};
export const setRecordPref = (on) => {
  try { localStorage.setItem(PREF_KEY, on ? "1" : "0"); } catch { /* private mode */ }
};

// Camera choice from the setup screen, carried into the interview for this tab
const CAMERA_KEY = "prepgenin-camera";
export const getCameraChoice = () => {
  try { return sessionStorage.getItem(CAMERA_KEY); } catch { return null; }
};
export const setCameraChoice = (on) => {
  try { sessionStorage.setItem(CAMERA_KEY, on ? "on" : "off"); } catch { /* private mode */ }
};

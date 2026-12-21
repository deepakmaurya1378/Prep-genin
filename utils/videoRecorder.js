// Records the webcam while an answer is being spoken.

const TYPES = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];

export const canRecordVideo = () => typeof window !== "undefined" && "MediaRecorder" in window;

// Phones generally let only one thing use the mic. Opening it here would starve
// the browser's speech recognition and lose the transcript, so video is silent there.
export const isPhoneOrTablet = () =>
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/**
 * Returns a handle whose stop() resolves to the finished video Blob (or null).
 * The camera stream stays open, because the on-screen preview still uses it.
 */
export async function startVideoRecording(cameraStream) {
  const videoTracks = cameraStream.getVideoTracks().filter((t) => t.readyState === "live");
  if (!videoTracks.length) throw new Error("Camera is not ready");

  let audioTracks = [];
  if (!isPhoneOrTablet()) {
    try {
      audioTracks = (await navigator.mediaDevices.getUserMedia({ audio: true })).getAudioTracks();
    } catch { /* keep going without sound */ }
  }

  const releaseMic = () => audioTracks.forEach((t) => t.stop());
  try {
    const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const recorder = new MediaRecorder(new MediaStream([...videoTracks, ...audioTracks]), {
      ...(mimeType && { mimeType }),
      videoBitsPerSecond: 1_000_000, // roughly 8 MB per minute
    });
    const chunks = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const finished = new Promise((resolve) => {
      recorder.onstop = () => {
        releaseMic();
        const type = (recorder.mimeType || mimeType || "video/webm").split(";")[0];
        resolve(chunks.length ? new Blob(chunks, { type }) : null);
      };
    });
    recorder.start(1000);
    return {
      stop() {
        if (recorder.state !== "inactive") recorder.stop();
        return finished;
      },
    };
  } catch (err) {
    releaseMic();
    throw err;
  }
}

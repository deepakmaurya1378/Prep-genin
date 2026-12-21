import { useCallback, useEffect, useRef, useState } from "react";

const HEARD_LEVEL = 0.02; // loud enough to be a voice rather than background hiss

/**
 * Live microphone test. `barsRef` goes on an element whose children are the meter
 * bars; they are updated directly so the page doesn't re-render 60 times a second.
 */
export function useMicCheck() {
  const [status, setStatus] = useState("off"); // off | asking | on | blocked
  const [heard, setHeard] = useState(false);
  const barsRef = useRef(null);
  const cleanupRef = useRef(null);
  const aliveRef = useRef(true);

  const release = useCallback(() => {
    cleanupRef.current?.();
    cleanupRef.current = null;
  }, []);

  const start = useCallback(async () => {
    if (cleanupRef.current) return true;
    setStatus("asking");
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      if (aliveRef.current) setStatus("blocked");
      return false;
    }
    if (!aliveRef.current || cleanupRef.current) {
      stream.getTracks().forEach((t) => t.stop());
      return false;
    }
    setStatus("on");
    let frame;
    let ctx;
    cleanupRef.current = () => {
      cancelAnimationFrame(frame);
      stream.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => {});
    };
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      let level = 0;
      const tick = () => {
        analyser.getByteTimeDomainData(samples);
        let sum = 0;
        for (const s of samples) sum += ((s - 128) / 128) ** 2;
        const rms = Math.sqrt(sum / samples.length);
        if (rms > HEARD_LEVEL) setHeard(true);
        level = Math.max(Math.min(1, rms * 7), level * 0.9); // quick rise, soft fall
        const bars = barsRef.current?.children || [];
        for (let i = 0; i < bars.length; i++) {
          bars[i].style.opacity = level * bars.length > i + 0.15 ? 1 : 0.25;
        }
        frame = requestAnimationFrame(tick);
      };
      tick();
    } catch { /* the meter is a bonus; the mic itself works */ }
    return true;
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      release(); // frees the mic for speech recognition on the next screen
    };
  }, [release]);

  return { status, heard, start, barsRef };
}

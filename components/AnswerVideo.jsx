"use client";

import React, { useEffect, useState } from "react";
import { Cloud, CloudUpload, Columns2, Download, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { chip } from "@/components/interviewStyles";
import { buttonStyle } from "@/components/ui/button";
import { deleteAttempt, listAttempts } from "@/utils/videoStore";
import { deleteCloudAttempt, listCloudAttempts, uploadAttempt } from "@/utils/cloudVideos";

const formatDate = (ms) =>
  ms
    ? new Date(ms).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
    : "Earlier recording";

const score = (attempt) => {
  const n = parseFloat(attempt?.rating);
  return Number.isFinite(n) ? n : null;
};

// Browser recordings have no duration in the file, which breaks the seek bar.
// Jumping to the end once makes the browser work it out.
const fixDuration = (e) => {
  const el = e.currentTarget;
  if (el.duration !== Infinity) return;
  el.addEventListener("durationchange", () => { el.currentTime = 0; }, { once: true });
  el.currentTime = 1e7;
};

/** One list from both places. An attempt saved in both is matched by its timestamp. */
function merge(local, cloud) {
  const online = new Set(cloud.map((v) => v.createdAt));
  const here = new Set(local.map((a) => a.createdAt));
  return [
    ...local.map((a) => ({ ...a, online: online.has(a.createdAt) })),
    ...cloud.filter((v) => !here.has(v.createdAt)).map((v) => ({ ...v, key: `online-${v.createdAt}`, online: true })),
  ].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}

function Player({ attempt, label }) {
  return (
    <figure className="min-w-0 min-h-0 flex flex-col lg:flex-1">
      <video
        key={attempt.url}
        src={attempt.url}
        controls
        playsInline
        preload="metadata"
        onLoadedMetadata={fixDuration}
        className="w-full aspect-video lg:aspect-auto lg:h-0 lg:flex-1 lg:min-h-[140px] object-contain rounded-xl border border-[color:var(--line)] bg-[#0a0e18]"
      />
      <figcaption className="mt-2 flex flex-wrap justify-between gap-x-3 text-sm text-[color:var(--ink-soft)]">
        <span><span className="font-medium text-[color:var(--ink)]">{label}</span> · {formatDate(attempt.createdAt)}</span>
        {score(attempt) !== null && <span className="font-medium tabular-nums text-[color:var(--ink)]">{score(attempt)}/10</span>}
      </figcaption>
    </figure>
  );
}

/**
 * Plays back the saved recordings of one answer, from this browser and from online storage.
 * Fills the height of its flex-column parent on laptops. Shows `empty` (nothing by default) if there are none. `onCount` reports how many there are.
 */
export default function AnswerVideo({ interviewId, question, version = 0, name = "answer", empty = null, onCount }) {
  const [attempts, setAttempts] = useState([]);
  const [selectedKey, setSelectedKey] = useState(null);
  const [comparing, setComparing] = useState(false);
  const [cloudOn, setCloudOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let urls = [];
    let cancelled = false;
    setAttempts([]);
    setLoaded(false);
    setSelectedKey(null);
    (async () => {
      const saved = await listAttempts(interviewId, question).catch((err) => {
        console.error("Could not load videos from this browser:", err);
        return [];
      });
      if (cancelled) return;
      const local = saved.map((a) => ({ ...a, url: URL.createObjectURL(a.blob) }));
      urls = local.map((a) => a.url);
      setAttempts(local); // show these straight away, then add the online ones
      try {
        const { enabled, videos } = await listCloudAttempts(interviewId, question);
        if (cancelled) return;
        setCloudOn(enabled);
        setAttempts(merge(local, videos));
      } catch (err) {
        console.error("Could not load online videos:", err);
      }
      if (!cancelled) setLoaded(true);
    })();
    return () => {
      cancelled = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [interviewId, question, version]);

  useEffect(() => {
    if (loaded) onCount?.(attempts.length);
  }, [loaded, attempts.length]);

  if (!attempts.length) return loaded ? empty : null;

  const latest = attempts.length - 1;
  const found = attempts.findIndex((a) => a.key === selectedKey);
  const index = found === -1 ? latest : found;
  const selected = attempts[index];
  const canCompare = attempts.length > 1;
  const showPair = canCompare && comparing;

  const from = score(attempts[0]);
  const to = score(attempts[latest]);
  const change = attempts.length > 1 && from !== null && to !== null ? Math.round((to - from) * 10) / 10 : null;

  const remove = async () => {
    setBusy(true);
    try {
      if (selected.online) await deleteCloudAttempt(interviewId, question, selected);
      if (selected.blob) await deleteAttempt(selected.key);
      setAttempts((list) => list.filter((a) => a.key !== selected.key));
      setSelectedKey(null);
      toast.success("Video deleted");
    } catch {
      toast.error("Could not delete the video. Please try again.");
    }
    setBusy(false);
  };

  const upload = async () => {
    setBusy(true);
    try {
      await uploadAttempt(interviewId, question, selected);
      setAttempts((list) => list.map((a) => (a.key === selected.key ? { ...a, online: true } : a)));
      toast.success("Video uploaded");
    } catch (err) {
      console.error("Upload failed:", err);
      toast.error(selected.blob.size > 100 * 1024 * 1024 ? err.message : "Upload failed. Check your internet and try again.");
    }
    setBusy(false);
  };

  // Online videos live on another domain, where a plain download link would just open the file
  const download = async () => {
    setBusy(true);
    try {
      const blob = selected.blob || (await fetch(selected.url).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(r.status)))));
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${name}-attempt-${index + 1}.${blob.type.includes("mp4") ? "mp4" : "webm"}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    } catch {
      toast.error("Download failed. Please try again.");
    }
    setBusy(false);
  };

  const action = buttonStyle({ variant: "secondary", size: "sm", className: "min-h-11 lg:min-h-9" });

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {canCompare && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {!showPair && (
            <div className="flex gap-1.5 overflow-x-auto min-w-0">
              {attempts.map((a, i) => (
                <button
                  key={a.key}
                  type="button"
                  aria-pressed={i === index}
                  onClick={() => setSelectedKey(a.key)}
                  className={`h-11 lg:h-9 px-3 whitespace-nowrap ${chip(i === index)}`}
                >
                  Attempt {i + 1}{score(a) !== null && ` · ${score(a)}/10`}
                </button>
              ))}
            </div>
          )}
          {change !== null && (
            <p className="text-sm tabular-nums text-[color:var(--ink-soft)]">
              First to latest: <span className="font-medium text-[color:var(--ink)]">{from} → {to}</span>{" "}
              {change === 0 ? "(no change)" : `(${change > 0 ? "+" : "−"}${Math.abs(change)})`}
            </p>
          )}
        </div>
      )}

      {showPair ? (
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row gap-4 [&>figure]:sm:flex-1">
          <Player attempt={attempts[0]} label="First" />
          <Player attempt={attempts[latest]} label="Latest" />
        </div>
      ) : (
        <Player attempt={selected} label={`Attempt ${index + 1}`} />
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {canCompare && (
          <button type="button" aria-pressed={comparing} onClick={() => setComparing((v) => !v)} className={action}>
            <Columns2 className="w-4 h-4" /> {comparing ? "Show one at a time" : "Compare first and latest"}
          </button>
        )}
        {!showPair && (
          <>
            {cloudOn && !selected.online && selected.createdAt && (
              <button type="button" onClick={upload} disabled={busy} className={action}>
                <CloudUpload className="w-4 h-4" /> Upload
              </button>
            )}
            <button type="button" onClick={download} disabled={busy} className={action}>
              <Download className="w-4 h-4" /> Download
            </button>
            <button type="button" onClick={remove} disabled={busy} className={action}>
              <Trash2 className="w-4 h-4" /> Delete video
            </button>
            <span className="inline-flex items-center gap-1.5 text-sm text-[color:var(--ink-soft)]">
              {selected.online ? <><Cloud className="w-4 h-4" /> Saved online</> : "Saved only in this browser"}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

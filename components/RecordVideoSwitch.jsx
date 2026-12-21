"use client";

import React from "react";

export default function RecordVideoSwitch({ on, onChange, disabled = false, onColor = "bg-[#1736c9] dark:bg-[#6f92ff]", className = "" }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`w-full flex items-center gap-4 text-left disabled:opacity-60 ${className}`}
    >
      <span className="flex-1 min-w-0">
        <span className="block text-[15px] font-semibold text-slate-900 dark:text-white">Record video of my answers</span>
        <span className="block text-sm text-slate-600 dark:text-slate-300">
          Watch yourself back after each answer. Saved privately to your account.
        </span>
      </span>
      <span className={`relative w-12 h-7 rounded-full shrink-0 transition-colors ${on ? onColor : "bg-slate-300 dark:bg-slate-600"}`}>
        <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${on ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

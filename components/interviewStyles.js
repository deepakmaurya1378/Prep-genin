// Shared look of the interview screens (setup, answering, results).
// They are always dark, whichever theme the rest of the site is using.
export const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300";
export const card = "rounded-2xl border border-white/[0.08] bg-[#151b2b] shadow-[0_1px_2px_rgba(0,0,0,0.3)]";
export const textLink = `font-medium text-indigo-300 hover:text-indigo-200 underline-offset-4 hover:underline rounded ${focus}`;

const button = `min-h-11 px-5 rounded-xl inline-flex items-center justify-center gap-2 font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${focus}`;
export const primary = `${button} bg-indigo-600 text-white hover:bg-indigo-700`;
export const secondary = `${button} border border-white/[0.12] text-slate-200 hover:bg-white/[0.05]`;

export const chip = (selected) =>
  `rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${focus} ${
    selected ? "bg-indigo-600 text-white" : "bg-white/[0.06] text-slate-300 enabled:hover:bg-white/[0.12]"
  }`;

// Shared look of the interview screens (setup, answering, results).
// They are always dark, whichever theme the rest of the site is using.
export const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300";
export const card = "rounded-2xl border border-white/[0.08] bg-[#151b2b] shadow-[0_1px_2px_rgba(0,0,0,0.3)]";
export const textLink = `font-medium text-indigo-300 hover:text-indigo-200 underline-offset-4 hover:underline rounded ${focus}`;

// Tabs and pickers: the chosen one looks primary, the others secondary
export const chip = (selected) =>
  `rounded-xl text-sm font-semibold transition-[filter,background-color] disabled:opacity-50 disabled:cursor-not-allowed ${focus} ${
    selected ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground enabled:hover:brightness-125"
  }`;

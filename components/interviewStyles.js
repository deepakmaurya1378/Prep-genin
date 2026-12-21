import { jakarta } from "@/components/Logo";

// Shared look of the interview screens (setup, answering, results).
// The --ink, --line, --cobalt... colours are in globals.css, each with a light and a dark value.
export const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
export const heading = `${jakarta.className} tracking-[-0.03em]`;
export const card = "rounded-3xl border border-[color:var(--line)] bg-card shadow-[0_16px_40px_-24px_rgba(13,22,56,0.35)]";
export const cobaltCard = "rounded-3xl bg-[var(--cobalt)] text-white shadow-[0_16px_40px_-24px_rgba(13,22,56,0.35)]";

// Tabs and pickers: the chosen one looks primary, the others secondary
export const chip = (selected) =>
  `rounded-xl text-sm font-semibold transition-[filter,background-color] disabled:opacity-50 disabled:cursor-not-allowed ${focus} ${
    selected ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground enabled:hover:brightness-95 dark:enabled:hover:brightness-125"
  }`;

import React from "react";
import Link from "next/link";
import Logo, { jakarta } from "@/components/Logo";
import { Silk } from "@/components/landing/Scene";

// Style objects, because Clerk's own dark theme overrides plain class names.
// Every part uses the site's colours, so the box is one even surface in both modes.
const flat = { background: "transparent", boxShadow: "none", border: "none" };
const field = {
  minHeight: "2.75rem",
  background: "var(--tint)",
  border: "1px solid var(--line-strong)",
  boxShadow: "none",
  color: "var(--ink)",
};
const soft = { color: "var(--ink-soft)" };

export const authElements = {
  rootBox: { width: "100%" },
  cardBox: { ...flat, width: "100%", borderRadius: 0 },
  card: { ...flat, borderRadius: 0 },
  headerTitle: { color: "var(--ink)" },
  headerSubtitle: soft,
  socialButtonsBlockButton: { ...field, "&:hover": { background: "var(--ice)" } },
  socialButtonsBlockButtonText: { color: "var(--ink)" },
  dividerLine: { background: "var(--line-strong)" },
  dividerText: soft,
  formFieldLabel: { color: "var(--ink)" },
  formFieldInput: field,
  formButtonPrimary: {
    minHeight: "2.75rem",
    background: "hsl(var(--primary))",
    border: "none",
    boxShadow: "none",
    "&::after": { display: "none" },
    "&:hover": { background: "hsl(var(--primary))", filter: "brightness(0.9)" },
  },
  footer: { ...flat, "& > *": { background: "transparent" } },
  footerAction: { background: "transparent" },
  footerActionText: soft,
};

/** Sign-in and sign-up, in the home page's style. */
export default function AuthScreen({ title, children }) {
  return (
    <div className="brand-surface landing-sky relative isolate overflow-hidden min-h-screen flex flex-col items-center justify-center px-4 py-10 text-[color:var(--ink)]">
      <Silk className="-z-10 h-[60%] lg:h-full" />
      <Link href="/" aria-label="PrepGenin home" className="mb-8 transition-transform duration-200 hover:scale-105">
        <Logo size="lg" />
      </Link>
      <h1 className={`${jakarta.className} tracking-[-0.03em] text-2xl sm:text-3xl text-center text-balance mb-6`}>{title}</h1>
      <div className="w-full max-w-sm min-h-[420px] rounded-3xl border border-[color:var(--line)] bg-card shadow-2xl shadow-[#0d1638]/15 overflow-hidden">
        {children}
      </div>
    </div>
  );
}

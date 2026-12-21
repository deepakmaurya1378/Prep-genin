import { Silk } from "@/components/landing/Scene";

/** Home page look behind the interview screens. Fills one laptop screen, with the footer below it. */
export default function InterviewLayout({ children }) {
  return (
    <div className="focus-screen brand-surface landing-sky relative isolate overflow-hidden -mx-5 md:-mx-20 -mb-10 px-4 sm:px-6 pb-5 text-[color:var(--ink)]">
      <Silk className="-z-10 h-[45%] lg:h-full" />
      <div className="flex-1 min-h-0 w-full max-w-[1200px] mx-auto flex flex-col">{children}</div>
    </div>
  );
}

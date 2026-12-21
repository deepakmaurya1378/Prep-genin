/** Fills exactly one laptop screen under the site header (see .focus-screen in globals.css). */
export default function InterviewLayout({ children }) {
  return (
    <div className="focus-screen dark -mx-5 md:-mx-20 -mb-10 px-4 sm:px-6 py-5 bg-[#0e1320] text-slate-100">
      <div className="flex-1 min-h-0 w-full max-w-[1200px] mx-auto flex flex-col">{children}</div>
    </div>
  );
}

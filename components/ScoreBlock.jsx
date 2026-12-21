import React from "react";
import { jakarta } from "@/components/Logo";

/** A score out of 10 on the home page's peach block. */
export default function ScoreBlock({ rating, label }) {
  const score = Math.round(parseFloat(rating) || 0);
  return (
    <div className="rounded-2xl bg-[var(--peach)] text-[#0d1638] px-4 py-3">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="font-semibold">{label}</h3>
        <p className={`${jakarta.className} text-3xl leading-none tracking-[-0.035em] tabular-nums`}>
          {rating}<span className="text-base">/10</span>
        </p>
      </div>
      <div aria-hidden="true" className="mt-3 grid grid-cols-10 gap-1">
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className={`h-1.5 rounded-full ${i < score ? "bg-[#1736c9]" : "bg-[#0d1638]/15"}`} />
        ))}
      </div>
    </div>
  );
}

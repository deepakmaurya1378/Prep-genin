import React from "react";

/** Interview room illustration. Shows an empty chair unless `candidate` is set. */
export default function RoomScene({ candidate = false }) {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 w-full h-full" aria-hidden="true">
      <rect width="320" height="180" fill="#ffd6ba" />
      <path d="M0 0H92L150 180H0z" fill="#ffe6d5" />
      <rect x="22" y="16" width="66" height="84" rx="4" fill="#fff" />
      <rect x="27" y="21" width="56" height="74" fill="#a8c6ff" />
      <path d="M27 95V76L45 58L58 74L70 62L83 78V95z" fill="#4468ee" />
      <path d="M45 58L48 72L43 95H70L58 74z" fill="#1736c9" />
      <path d="M54 21h2v74h-2z" fill="#fff" />
      <rect x="232" y="62" width="66" height="5" rx="1" fill="#c9805a" />
      <path d="M238 34h8v28h-8zM258 40h7v22h-7z" fill="#1736c9" />
      <path d="M247 28h10v34h-10z" fill="#4468ee" />
      <path d="M276 50h14l-2 12h-10z" fill="#fff4ea" />
      <path d="M283 50c-9-4-10-13-8-18 6 3 9 9 8 18zM283 50c0-9 4-15 11-16 1 7-3 14-11 16z" fill="#3f7d5c" />
      {candidate ? (
        <>
          <path d="M88 180c2-34 26-48 72-48s70 14 72 48z" fill="#1736c9" />
          <path d="M166 132c42 1 64 15 66 48h-54z" fill="#1129a3" />
          <path d="M146 110h28v22c0 10-28 10-28 0z" fill="#b8693f" />
          <path d="M128 72c0-30 64-30 64 0v18c0 40-64 40-64 0z" fill="#d98a5c" />
          <path d="M166 50c16 2 26 10 26 22v18c0 18-13 29-27 30 10-18 12-44 1-70z" fill="#c4754a" />
          <path d="M124 80c-6-38 14-54 38-53 26 0 40 18 34 53l-6 2c0-14-5-22-12-27-14 7-32 8-42 5-5 5-7 12-7 22z" fill="#1c1533" />
          <circle cx="147" cy="85" r="2.6" fill="#1c1533" />
          <circle cx="173" cy="85" r="2.6" fill="#1c1533" />
          <path d="M142 77q5-3 10 0M168 77q5-3 10 0" stroke="#1c1533" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M150 101q10 8 20 0" stroke="#7c3520" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <path d="M152 128h16v52h-16z" fill="#0d1638" />
          <rect x="116" y="62" width="88" height="84" rx="20" fill="#1736c9" />
          <path d="M166 62h18a20 20 0 0 1 20 20v44a20 20 0 0 1-20 20h-30c14-24 20-54 12-84z" fill="#1129a3" />
          <rect x="98" y="152" width="124" height="28" rx="12" fill="#4468ee" />
        </>
      )}
    </svg>
  );
}

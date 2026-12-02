"use client";

import React from "react";
import { PhoneCall, Sparkles } from "lucide-react";

interface OrcaSignatureProps {
  compact?: boolean;
  className?: string;
}

export default function OrcaSignature({ compact = false, className = "" }: OrcaSignatureProps) {
  if (compact) {
    return (
      <div
        className={`flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-500 font-semibold ${className}`}
        dir="rtl"
      >
        <span>تطوير: شركة أوركا للحلول البرمجية والذكاء الاصطناعي (Orca Tech) 🐬</span>
        <span className="text-slate-300">•</span>
        <span>م / حمزة عباس</span>
        <span className="text-slate-300">•</span>
        <a
          href="tel:01018671000"
          dir="ltr"
          className="text-orange-600 font-black hover:underline inline-flex items-center gap-1"
        >
          <PhoneCall size={11} />
          01018671000
        </a>
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl bg-slate-50 border border-slate-200/90 px-4 py-3 text-center shadow-xs ${className}`}
      dir="rtl"
    >
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-slate-700">
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-[11px] font-black">
          <Sparkles size={12} />
          Orca Tech 🐬
        </span>
        <span>
          تصميم وتطوير المنظومة الذكية: <strong>م / حمزة عباس</strong> — شركة أوركا للحلول البرمجية والذكاء الاصطناعي
        </span>
        <a
          href="tel:01018671000"
          dir="ltr"
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-900 text-white text-[11px] font-black hover:bg-orange-600 transition"
        >
          <PhoneCall size={11} />
          01018671000
        </a>
      </div>
    </div>
  );
}

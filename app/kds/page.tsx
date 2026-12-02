"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChefHat, CheckCircle2, Flame, RefreshCw, ArrowRight, Volume2, VolumeX } from "lucide-react";
import OrcaSignature from "@/components/OrcaSignature";
import { unlockNotificationAudio, playKitchenBell } from "@/lib/sound";

export default function KdsKitchenPage() {
  const [branches, setBranches] = useState<any[]>([]);
  const [branchId, setBranchId] = useState("ALL");
  const [tickets, setTickets] = useState<any[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(true);
  const seenTicketIdsRef = useRef<Set<string>>(new Set());
  const initialSyncedRef = useRef(false);

  useEffect(() => {
    const unlock = () => unlockNotificationAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  const loadKds = async (bId: string) => {
    const res = await fetch(`/api/kds?branchId=${bId}`);
    const d = await res.json();
    if (d.success) {
      const list = d.tickets || [];
      if (!initialSyncedRef.current) {
        list.forEach((t: any) => seenTicketIdsRef.current.add(t.id));
        initialSyncedRef.current = true;
      } else {
        const fresh = list.filter((t: any) => !seenTicketIdsRef.current.has(t.id));
        list.forEach((t: any) => seenTicketIdsRef.current.add(t.id));
        if (fresh.length > 0 && soundEnabledRef.current) {
          playKitchenBell();
        }
      }
      setTickets(list);
    }
  };

  useEffect(() => {
    fetch("/api/branches").then((r) => r.json()).then((d) => d.success && setBranches(d.branches || []));
    try {
      const s = localStorage.getItem("sz_staff");
      if (s) {
        const parsed = JSON.parse(s);
        if (parsed.branchId) setBranchId(parsed.branchId);
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadKds(branchId);
    const t = setInterval(() => loadKds(branchId), 4000);
    return () => clearInterval(t);
  }, [branchId]);

  const updateTicket = async (ticketId: string, status: string) => {
    await fetch("/api/kds", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketId, status }),
    });
    loadKds(branchId);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-6" dir="rtl">
      <div className="max-w-7xl mx-auto w-full space-y-6">
        <header className="bg-white border border-slate-200 rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-orange-50 text-orange-600 border border-orange-200">
              <ChefHat size={24} />
            </div>
            <div>
              <h1 className="text-lg font-black text-slate-900">شاشة مطبخ شرمب زون (KDS Live)</h1>
              <p className="text-xs text-slate-500">تحديث لحظي كل 4 ثوانٍ لتذاكر الصالة والدليفري والتيك أواي</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-300 text-xs font-black"
            >
              <option value="ALL">جميع الفروع</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.nameAr}</option>)}
            </select>
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                soundEnabledRef.current = next;
                if (next) {
                  unlockNotificationAudio();
                  playKitchenBell();
                }
              }}
              className={`px-3 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1 cursor-pointer border ${
                soundEnabled ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-slate-100 text-slate-500 border-slate-300"
              }`}
            >
              {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              <span>{soundEnabled ? "جرس المطبخ 🔔" : "صامت"}</span>
            </button>
            <button type="button" onClick={() => loadKds(branchId)} className="p-2.5 rounded-xl bg-slate-100 cursor-pointer"><RefreshCw size={15} /></button>
            <Link href="/" className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-black inline-flex items-center gap-1">
              <ArrowRight size={14} /> الرئيسية
            </Link>
          </div>
        </header>

        {tickets.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-16 text-center text-sm font-bold text-slate-400">
            🍳 المطبخ هادئ حالياً — لا توجد طلبات قيد التجهيز
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {tickets.map((tk) => {
              let items: any[] = [];
              try { items = JSON.parse(tk.itemsJson || "[]"); } catch {}
              const ord = tk.order;
              return (
                <div
                  key={tk.id}
                  className={`bg-white border-2 rounded-3xl p-5 shadow-sm flex flex-col justify-between gap-4 ${
                    tk.status === "IN_PREPARATION" ? "border-orange-400" : "border-sky-300"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <div>
                        <span className="font-mono text-sm font-black text-slate-900">{ord?.orderNumber}</span>
                        <div className="text-[11px] font-bold text-slate-500">
                          {tk.branch?.nameAr} •{" "}
                          {ord?.orderType === "DINE_IN"
                            ? `صالة طاولة #${ord.tableNumber}`
                            : ord?.orderType === "DELIVERY"
                            ? "دليفري 🛵"
                            : "تيك أواي 🛍️"}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black ${
                          tk.status === "IN_PREPARATION" ? "bg-orange-100 text-orange-800" : "bg-sky-100 text-sky-800"
                        }`}
                      >
                        {tk.status === "IN_PREPARATION" ? "جاري الطهي 🔥" : "بون جديد"}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {items.map((it, i) => (
                        <div key={i} className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs">
                          <div className="font-black text-slate-900 flex justify-between">
                            <span>{it.name}</span>
                            <span className="text-orange-600 text-sm">× {it.qty}</span>
                          </div>
                          {it.notes && <div className="text-[11px] text-rose-600 font-bold mt-0.5">📝 {it.notes}</div>}
                        </div>
                      ))}
                    </div>

                    {ord?.notes && (
                      <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-900">
                        ملاحظة: {ord.notes}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    {tk.status === "QUEUED" && (
                      <button
                        type="button"
                        onClick={() => updateTicket(tk.id, "IN_PREPARATION")}
                        className="flex-1 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Flame size={14} /> بدء التجهيز
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => updateTicket(tk.id, "DONE")}
                      className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 size={14} /> جاهز للتسليم
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <OrcaSignature compact className="mt-8" />
    </div>
  );
}

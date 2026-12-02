"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Tablet, CheckCircle2, Plus, Minus, Receipt, RefreshCw, LogOut, Bell, Shield, ArrowRight, Volume2, VolumeX } from "lucide-react";
import OrcaSignature from "@/components/OrcaSignature";
import PwaInstallButton from "@/components/PwaInstallButton";
import { MENU_CATEGORIES } from "@/lib/categories";
import { unlockNotificationAudio, playReadyChime, playBillRequestChime } from "@/lib/sound";

export default function WaiterTabletPage() {
  const [staff, setStaff] = useState<any>(null);
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");

  const [branches, setBranches] = useState<any[]>([]);
  const [branchId, setBranchId] = useState("");
  const [tables, setTables] = useState<any[]>([]);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [catFilter, setCatFilter] = useState("ALL");
  const [readyOrders, setReadyOrders] = useState<any[]>([]);
  const [selectedTable, setSelectedTable] = useState<any>(null);
  const [activeOrder, setActiveOrder] = useState<any>(null);
  const [cart, setCart] = useState<Array<{ item: any; qty: number }>>([]);
  const [msg, setMsg] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(true);
  const seenReadyIdsRef = useRef<Set<string>>(new Set());
  const seenBillTblIdsRef = useRef<Set<string>>(new Set());
  const initialSyncedRef = useRef(false);

  useEffect(() => {
    const unlock = () => unlockNotificationAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  useEffect(() => {
    try {
      const s = localStorage.getItem("sz_staff");
      if (s) {
        const parsed = JSON.parse(s);
        setStaff(parsed);
        if (parsed.branchId) setBranchId(parsed.branchId);
      }
    } catch {}
    fetch("/api/branches").then((r) => r.json()).then((d) => {
      if (d.success) {
        setBranches(d.branches || []);
        setBranchId((prev) => prev || d.branches?.[0]?.id || "");
      }
    });
    fetch("/api/menu").then((r) => r.json()).then((d) => d.success && setMenuItems(d.items || []));
  }, []);

  const refreshData = async (bId: string) => {
    if (!bId) return;
    const [tRes, oRes] = await Promise.all([
      fetch(`/api/tables?branchId=${bId}`),
      fetch(`/api/orders?branchId=${bId}&status=READY_TO_SERVE`),
    ]);
    const [tData, oData] = await Promise.all([tRes.json(), oRes.json()]);
    const nextTables = tData.success ? tData.tables || [] : [];
    const nextReady = oData.success ? oData.orders || [] : [];

    if (!initialSyncedRef.current) {
      nextReady.forEach((o: any) => seenReadyIdsRef.current.add(o.id));
      nextTables.filter((t: any) => t.status === "BILL_REQUESTED").forEach((t: any) => seenBillTblIdsRef.current.add(t.id));
      initialSyncedRef.current = true;
    } else {
      const newReady = nextReady.filter((o: any) => !seenReadyIdsRef.current.has(o.id));
      const newBills = nextTables.filter((t: any) => t.status === "BILL_REQUESTED" && !seenBillTblIdsRef.current.has(t.id));
      nextReady.forEach((o: any) => seenReadyIdsRef.current.add(o.id));
      nextTables.filter((t: any) => t.status === "BILL_REQUESTED").forEach((t: any) => seenBillTblIdsRef.current.add(t.id));

      if (newReady.length > 0 && soundEnabledRef.current) playReadyChime();
      else if (newBills.length > 0 && soundEnabledRef.current) playBillRequestChime();
    }

    if (tData.success) setTables(nextTables);
    if (oData.success) setReadyOrders(nextReady);
  };

  useEffect(() => {
    if (!staff || !branchId) return;
    refreshData(branchId);
    const t = setInterval(() => refreshData(branchId), 6000);
    return () => clearInterval(t);
  }, [staff, branchId]);

  const selectTable = async (tbl: any) => {
    setSelectedTable(tbl);
    setMsg("");
    const res = await fetch(`/api/tables?branchId=${branchId}&tableNumber=${encodeURIComponent(tbl.tableNumber)}`);
    const d = await res.json();
    if (d.success) setActiveOrder(d.activeOrder || null);
  };

  const sendWaiterOrder = async () => {
    if (!selectedTable || cart.length === 0) return;
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        branchId,
        orderType: "DINE_IN",
        tableNumber: selectedTable.tableNumber,
        waiterName: staff.name,
        addedBy: "WAITER",
        items: cart.map((c) => ({ menuItemId: c.item.id, quantity: c.qty })),
      }),
    });
    const d = await res.json();
    if (d.success) {
      setMsg(d.message);
      setCart([]);
      setActiveOrder(d.order);
      refreshData(branchId);
    }
  };

  if (!staff) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-6" dir="rtl">
        <div className="max-w-md w-full mx-auto my-auto space-y-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-black inline-flex items-center gap-1.5 shadow-2xs transition">
              <ArrowRight size={15} />
              <span>العودة للموقع الرئيسي</span>
            </Link>
            <PwaInstallButton variant="compact" target="waiter" />
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setErr("");
              const r = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username: u, password: p, pin }),
              });
              const d = await r.json();
              if (d.success) {
                setStaff(d.user);
                if (d.user.branchId) setBranchId(d.user.branchId);
                localStorage.setItem("sz_staff", JSON.stringify(d.user));
              } else setErr(d.error || "خطأ في الدخول");
            }}
            autoComplete="off"
            className="bg-white border border-slate-200 rounded-3xl w-full p-7 shadow-xl space-y-4"
          >
            <div className="text-center space-y-1">
              <img src="/shrimp-logo.jpg" alt="" className="w-14 h-14 mx-auto rounded-2xl border border-slate-200" />
              <h1 className="text-lg font-black text-slate-900">تابلت الويتر — Shrimp Zone</h1>
              <p className="text-xs text-slate-500">سجل دخولك لفتح الترابيزات وإرسال الطلبات للمطبخ</p>
            </div>
            {err && <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold">{err}</div>}
            <input required autoComplete="off" readOnly onFocus={(e) => e.currentTarget.removeAttribute("readOnly")} placeholder="اسم المستخدم" value={u} onChange={(e) => setU(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-bold" />
            <input required type="password" autoComplete="new-password" readOnly onFocus={(e) => e.currentTarget.removeAttribute("readOnly")} placeholder="كلمة المرور" value={p} onChange={(e) => setP(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-bold" />
            <input required type="password" inputMode="numeric" autoComplete="off" readOnly onFocus={(e) => e.currentTarget.removeAttribute("readOnly")} placeholder="PIN" value={pin} onChange={(e) => setPin(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-mono" />
            <button type="submit" className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-black text-xs cursor-pointer transition">دخول التابلت</button>

            <div className="flex flex-wrap justify-center gap-2 pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-500">
              <Link href="/pos" className="hover:text-orange-600">شاشة الكاشير</Link>
              <span>•</span>
              <Link href="/admin" className="hover:text-orange-600">بوابة الإدارة</Link>
              <span>•</span>
              <Link href="/order" className="hover:text-orange-600">طلب الصالة QR</Link>
            </div>
          </form>
        </div>
        <OrcaSignature compact />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-10" dir="rtl">
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <Tablet size={22} className="text-orange-600" />
          <div>
            <div className="text-sm font-black text-slate-900">تابلت الويتر • {staff.name}</div>
            <div className="text-[11px] text-slate-500">{branches.find((b) => b.id === branchId)?.nameAr}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!staff.branchId && (
            <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-300 text-xs font-bold">
              {branches.map((b) => <option key={b.id} value={b.id}>{b.nameAr}</option>)}
            </select>
          )}
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              soundEnabledRef.current = next;
              if (next) {
                unlockNotificationAudio();
                playReadyChime();
              }
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1 cursor-pointer border ${
              soundEnabled ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-slate-100 text-slate-500 border-slate-300"
            }`}
          >
            {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            <span>{soundEnabled ? "الجرس 🔔" : "صامت"}</span>
          </button>
          <button type="button" onClick={() => refreshData(branchId)} className="p-2 rounded-xl bg-slate-100 cursor-pointer"><RefreshCw size={14} /></button>
          <Link href="/" className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold">الرئيسية</Link>
          <button type="button" onClick={() => { localStorage.removeItem("sz_staff"); setStaff(null); }} className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-black flex items-center gap-1 cursor-pointer"><LogOut size={13} /> خروج</button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-5 space-y-5">
        {readyOrders.length > 0 && (
          <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-3.5 flex flex-wrap items-center gap-3">
            <Bell size={18} className="text-emerald-700 animate-bounce" />
            <span className="text-xs font-black text-emerald-950">طلبات جاهزة للتقديم من المطبخ:</span>
            {readyOrders.map((ro) => (
              <span key={ro.id} className="px-3 py-1 rounded-full bg-white border border-emerald-300 text-xs font-black text-emerald-800">
                {ro.orderType === "DINE_IN" ? `طاولة #${ro.tableNumber}` : ro.orderNumber}
              </span>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Tables Grid */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-4 space-y-3 h-fit">
            <h2 className="text-sm font-black text-slate-900">ترابيزات الصالة ({tables.length})</h2>
            <div className="grid grid-cols-3 gap-2">
              {tables.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTable(t)}
                  className={`p-3 rounded-2xl border-2 text-center cursor-pointer transition ${
                    selectedTable?.id === t.id ? "ring-2 ring-slate-900 " : ""
                  }${
                    t.status === "BILL_REQUESTED"
                      ? "bg-rose-50 border-rose-400 text-rose-900"
                      : t.status === "OCCUPIED"
                      ? "bg-orange-50 border-orange-300 text-orange-950"
                      : "bg-emerald-50/60 border-emerald-200 text-emerald-900"
                  }`}
                >
                  <div className="text-base font-black">#{t.tableNumber}</div>
                  <div className="text-[10px] font-bold">
                    {t.status === "BILL_REQUESTED" ? "طلب شيك 🧾" : t.status === "OCCUPIED" ? "مشغولة" : "متاحة"}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Menu & Order Entry for Selected Table */}
          <div className="lg:col-span-8 space-y-4">
            {!selectedTable ? (
              <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-sm font-bold text-slate-500">
                اختر أي ترابيزة من اليمين لإضافة طلب أو متابعة الشيك
              </div>
            ) : (
              <div className="space-y-4">
                {msg && <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">{msg}</div>}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-7 space-y-2.5">
                    <div className="flex flex-wrap gap-1">
                      {MENU_CATEGORIES.map((c) => (
                        <button
                          key={c.key}
                          type="button"
                          onClick={() => setCatFilter(c.key)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                            catFilter === c.key ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600"
                          }`}
                        >
                          {c.shortLabel}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 max-h-[520px] overflow-y-auto">
                    {menuItems
                      .filter((m) => (catFilter === "ALL" ? true : m.category === catFilter))
                      .map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setCart((p) => {
                            const ex = p.find((x) => x.item.id === item.id);
                            return ex ? p.map((x) => (x.item.id === item.id ? { ...x, qty: x.qty + 1 } : x)) : [...p, { item, qty: 1 }];
                          })
                        }
                        className="bg-white border border-slate-200 hover:border-orange-500 rounded-2xl p-3 text-right space-y-1 cursor-pointer"
                      >
                        <div className="text-xs font-black text-slate-900">{item.nameAr}</div>
                        <div className="text-xs font-black text-orange-600">{item.price} ج.م</div>
                      </button>
                    ))}
                    </div>
                  </div>

                  <div className="md:col-span-5 bg-white border-2 border-orange-200 rounded-3xl p-4 space-y-3 h-fit">
                    <div className="font-black text-sm">طاولة #{selectedTable.tableNumber}</div>
                    {cart.map((c) => (
                      <div key={c.item.id} className="flex justify-between items-center text-xs bg-slate-50 p-2 rounded-xl">
                        <span className="font-bold">{c.item.nameAr} × {c.qty}</span>
                        <button type="button" onClick={() => setCart((p) => p.filter((x) => x.item.id !== c.item.id))} className="text-rose-600 font-black cursor-pointer">×</button>
                      </div>
                    ))}
                    <button
                      type="button"
                      disabled={cart.length === 0}
                      onClick={sendWaiterOrder}
                      className="w-full py-3 rounded-xl bg-orange-600 text-white text-xs font-black cursor-pointer disabled:opacity-40"
                    >
                      إرسال للمطبخ ({cart.reduce((s, c) => s + c.item.price * c.qty, 0)} ج.م)
                    </button>

                    {activeOrder && (
                      <div className="pt-3 border-t border-slate-200 text-xs space-y-1">
                        <div className="font-black text-sky-800 flex items-center gap-1"><Receipt size={13} /> الشيك الحالي ({activeOrder.finalAmount} ج.م)</div>
                        {activeOrder.items?.map((it: any) => (
                          <div key={it.id} className="flex justify-between text-[11px] text-slate-600">
                            <span>{it.itemName} × {it.quantity}</span>
                            <span>{it.total} ج.م</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

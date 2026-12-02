"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Monitor,
  Plus,
  Minus,
  ShoppingCart,
  Receipt,
  Truck,
  CheckCircle2,
  LogOut,
  RefreshCw,
  Clock,
  ArrowRight,
} from "lucide-react";
import OrcaSignature from "@/components/OrcaSignature";
import PwaInstallButton from "@/components/PwaInstallButton";
import { MENU_CATEGORIES } from "@/lib/categories";

export default function BranchPosCashierPage() {
  const [staff, setStaff] = useState<any>(null);
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");

  const [branches, setBranches] = useState<any[]>([]);
  const [branchId, setBranchId] = useState("");
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [catFilter, setCatFilter] = useState("ALL");
  const [orders, setOrders] = useState<any[]>([]);
  const [openShift, setOpenShift] = useState<any>(null);

  // Takeaway / Quick Cashier Cart
  const [cart, setCart] = useState<Array<{ item: any; qty: number }>>([]);
  const [orderType, setOrderType] = useState<"TAKEAWAY" | "DINE_IN" | "DELIVERY">("TAKEAWAY");
  const [tableNo, setTableNo] = useState("");
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [payMethod, setPayMethod] = useState("CASH");
  const [driverInputs, setDriverInputs] = useState<Record<string, { name: string; phone: string }>>({});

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

  const loadPosData = async (bId: string) => {
    if (!bId) return;
    const [oRes, fRes] = await Promise.all([
      fetch(`/api/orders?branchId=${bId}`),
      fetch(`/api/finance?branchId=${bId}`),
    ]);
    const [oData, fData] = await Promise.all([oRes.json(), fRes.json()]);
    if (oData.success) setOrders(oData.orders || []);
    if (fData.success) {
      const myOpen = (fData.shifts || []).find((sh: any) => sh.status === "OPEN" && sh.cashierUser === staff?.username);
      setOpenShift(myOpen || null);
    }
  };

  useEffect(() => {
    if (!staff || !branchId) return;
    loadPosData(branchId);
    const t = setInterval(() => loadPosData(branchId), 6000);
    return () => clearInterval(t);
  }, [staff, branchId]);

  const createPosOrder = async () => {
    if (cart.length === 0) return;
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        branchId,
        orderType,
        tableNumber: orderType === "DINE_IN" ? tableNo : undefined,
        customerName: custName || (orderType === "TAKEAWAY" ? "عميل تيك أواي" : undefined),
        customerPhone: custPhone || undefined,
        cashierName: staff.name,
        paymentMethod: payMethod,
        payImmediately: orderType === "TAKEAWAY",
        addedBy: "CASHIER",
        items: cart.map((c) => ({ menuItemId: c.item.id, quantity: c.qty })),
      }),
    });
    const d = await res.json();
    if (d.success) {
      setCart([]);
      setTableNo("");
      setCustName("");
      setCustPhone("");
      loadPosData(branchId);
      alert(d.message);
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
            <PwaInstallButton variant="compact" target="pos" />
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
              } else setErr(d.error || "خطأ في البيانات");
            }}
            autoComplete="off"
            className="bg-white border border-slate-200 rounded-3xl w-full p-7 shadow-xl space-y-4"
          >
            <div className="text-center space-y-1">
              <img src="/shrimp-logo.jpg" alt="" className="w-14 h-14 mx-auto rounded-2xl border border-slate-200" />
              <h1 className="text-lg font-black text-slate-900">كاشير الفروع POS — شرمب زون</h1>
              <p className="text-xs text-slate-500">يدعم عدة كاشيرات بالفرع مع ورديات مستقلة وتيك أواي وتقفيل شيكات</p>
            </div>
            {err && <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold">{err}</div>}
            <input required autoComplete="off" readOnly onFocus={(e) => e.currentTarget.removeAttribute("readOnly")} placeholder="اسم المستخدم (مثل cashier1)" value={u} onChange={(e) => setU(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-bold" />
            <input required type="password" autoComplete="new-password" readOnly onFocus={(e) => e.currentTarget.removeAttribute("readOnly")} placeholder="كلمة المرور" value={p} onChange={(e) => setP(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-bold" />
            <input required type="password" inputMode="numeric" autoComplete="off" readOnly onFocus={(e) => e.currentTarget.removeAttribute("readOnly")} placeholder="PIN" value={pin} onChange={(e) => setPin(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-mono" />
            <button type="submit" className="w-full py-3 rounded-xl bg-slate-900 hover:bg-orange-600 text-white font-black text-xs cursor-pointer transition">فتح شاشة الكاشير</button>

            <div className="flex flex-wrap justify-center gap-2 pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-500">
              <Link href="/admin" className="hover:text-orange-600">بوابة الإدارة</Link>
              <span>•</span>
              <Link href="/waiter" className="hover:text-orange-600">تابلت الويتر</Link>
              <span>•</span>
              <Link href="/kds" className="hover:text-orange-600">شاشة المطبخ KDS</Link>
            </div>
          </form>
        </div>
        <OrcaSignature compact />
      </div>
    );
  }

  const activeQueue = orders.filter((o) => o.status !== "COMPLETED" && o.status !== "CANCELLED");

  return (
    <div className="min-h-screen bg-slate-50 pb-10" dir="rtl">
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <Monitor size={20} className="text-sky-600" />
          <div>
            <div className="text-sm font-black text-slate-900">كاشير {staff.name} • {branches.find((b) => b.id === branchId)?.nameAr}</div>
            <div className="text-[11px] text-slate-500">
              {openShift ? `وردية مفتوحة منذ ${new Date(openShift.openedAt).toLocaleTimeString("ar-EG")}` : "الوردية مغلقة — افتح ورديتك لمتابعة الدرج"}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!openShift ? (
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/finance", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "OPEN_SHIFT", branchId, cashierName: staff.name, cashierUser: staff.username, openingFloat: 500 }),
                });
                loadPosData(branchId);
              }}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-black cursor-pointer"
            >
              فتح وردية كاشير
            </button>
          ) : (
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/finance", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "CLOSE_SHIFT", shiftId: openShift.id }),
                });
                loadPosData(branchId);
                alert("✅ تم تقفيل ورديتك وترحيل المبيعات");
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-black cursor-pointer"
            >
              تقفيل الوردية
            </button>
          )}
          {!staff.branchId && (
            <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="px-2.5 py-1.5 rounded-xl bg-slate-100 border border-slate-300 text-xs font-bold">
              {branches.map((b) => <option key={b.id} value={b.id}>{b.nameAr}</option>)}
            </select>
          )}
          <Link href="/" className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold">الرئيسية</Link>
          <button type="button" onClick={() => { localStorage.removeItem("sz_staff"); setStaff(null); }} className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-black cursor-pointer"><LogOut size={13} /></button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: New Takeaway / Dine-in Order Entry */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-4 space-y-3">
            <div className="flex flex-wrap gap-2 items-center justify-between">
              <div className="flex gap-1.5">
                {[
                  { k: "TAKEAWAY", l: "تيك أواي مباشر 🛍️" },
                  { k: "DINE_IN", l: "طاولة صالة 🍽️" },
                  { k: "DELIVERY", l: "دليفري هاتف 🛵" },
                ].map((t) => (
                  <button
                    key={t.k}
                    type="button"
                    onClick={() => setOrderType(t.k as any)}
                    className={`px-3 py-2 rounded-xl text-xs font-black cursor-pointer ${
                      orderType === t.k ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {t.l}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              {orderType === "DINE_IN" && (
                <input placeholder="رقم الترابيزة" value={tableNo} onChange={(e) => setTableNo(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold" />
              )}
              <input placeholder="اسم العميل (اختياري)" value={custName} onChange={(e) => setCustName(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300" />
              <input placeholder="الموبايل" value={custPhone} onChange={(e) => setCustPhone(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300" />
            </div>

            <div className="flex flex-wrap gap-1 pt-1">
              {MENU_CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setCatFilter(c.key)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                    catFilter === c.key ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {c.shortLabel}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[380px] overflow-y-auto pt-1">
              {menuItems
                .filter((m) => (catFilter === "ALL" ? true : m.category === catFilter))
                .map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    setCart((p) => {
                      const ex = p.find((x) => x.item.id === m.id);
                      return ex ? p.map((x) => (x.item.id === m.id ? { ...x, qty: x.qty + 1 } : x)) : [...p, { item: m, qty: 1 }];
                    })
                  }
                  className="p-3 rounded-2xl bg-slate-50 hover:bg-orange-50 border border-slate-200 hover:border-orange-300 text-right space-y-1 cursor-pointer"
                >
                  <div className="text-xs font-black text-slate-900">{m.nameAr}</div>
                  <div className="text-xs font-black text-orange-600">{m.price} ج.م</div>
                </button>
              ))}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-slate-200 pt-3 space-y-2 text-xs">
                {cart.map((c) => (
                  <div key={c.item.id} className="flex justify-between items-center">
                    <span className="font-bold">{c.item.nameAr} × {c.qty}</span>
                    <div className="flex gap-2 items-center">
                      <span className="font-black">{c.item.price * c.qty} ج.م</span>
                      <button type="button" onClick={() => setCart((p) => p.filter((x) => x.item.id !== c.item.id))} className="text-rose-600 font-black cursor-pointer">×</button>
                    </div>
                  </div>
                ))}
                <div className="flex gap-2 items-center pt-1">
                  <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-300 font-bold">
                    <option value="CASH">كاش</option>
                    <option value="CARD">فيزا</option>
                    <option value="INSTAPAY">إنستاباي</option>
                  </select>
                  <button type="button" onClick={createPosOrder} className="flex-1 py-2.5 rounded-xl bg-orange-600 text-white font-black cursor-pointer">
                    اعتماد وإرسال للمطبخ ({cart.reduce((s, c) => s + c.item.price * c.qty, 0)} ج.م)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Active Branch Checks & Delivery Dispatch Queue */}
        <div className="lg:col-span-5 space-y-3">
          <div className="bg-white border border-slate-200 rounded-3xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">الشيكات المفتوحة وطلبات الفرع ({activeQueue.length})</h3>
              <button type="button" onClick={() => loadPosData(branchId)} className="p-1.5 rounded-xl bg-slate-100 cursor-pointer"><RefreshCw size={13} /></button>
            </div>
            <div className="space-y-3 max-h-[560px] overflow-y-auto">
              {activeQueue.map((ord) => (
                <div key={ord.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                  <div className="flex justify-between font-black">
                    <span>
                      {ord.orderNumber} •{" "}
                      {ord.orderType === "DINE_IN" ? `طاولة #${ord.tableNumber}` : ord.orderType === "DELIVERY" ? "دليفري 🛵" : "تيك أواي"}
                    </span>
                    <span className="text-orange-700">{ord.finalAmount} ج.م</span>
                  </div>
                  {ord.billRequested && (
                    <div className="p-2 rounded-xl bg-rose-100 text-rose-800 font-black text-[11px]">
                      🧾 العميل طلب الشيك ({ord.billPaymentMethod})!
                    </div>
                  )}
                  <div className="text-[11px] text-slate-600">
                    {ord.items?.map((it: any) => `${it.itemName}×${it.quantity}`).join("، ")}
                  </div>

                  {ord.orderType === "DELIVERY" && ord.status !== "OUT_FOR_DELIVERY" && (
                    <div className="flex gap-1.5">
                      <input
                        placeholder="اسم الطيار"
                        value={driverInputs[ord.id]?.name || ""}
                        onChange={(e) => setDriverInputs({ ...driverInputs, [ord.id]: { name: e.target.value, phone: driverInputs[ord.id]?.phone || "" } })}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch("/api/orders", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              orderId: ord.id,
                              status: "OUT_FOR_DELIVERY",
                              driverName: driverInputs[ord.id]?.name || "طيار الفرع",
                            }),
                          });
                          loadPosData(branchId);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-black cursor-pointer"
                      >
                        خروج طيار 🛵
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/orders", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ orderId: ord.id, action: "SETTLE", cashierName: staff.name }),
                      });
                      loadPosData(branchId);
                    }}
                    className="w-full py-2 rounded-xl bg-emerald-600 text-white font-black flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 size={13} /> تحصيل وإغلاق الفاتورة
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

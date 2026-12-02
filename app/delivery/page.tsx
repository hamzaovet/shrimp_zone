"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Truck,
  Plus,
  Minus,
  ShoppingCart,
  CheckCircle2,
  MapPin,
  ArrowRight,
  Search,
  Star,
} from "lucide-react";
import OrcaSignature from "@/components/OrcaSignature";
import { MENU_CATEGORIES } from "@/lib/categories";

function DeliveryInner() {
  const searchParams = useSearchParams();
  const initialBranch = searchParams.get("branch") || "";

  const [branches, setBranches] = useState<any[]>([]);
  const [branchId, setBranchId] = useState("");
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [catFilter, setCatFilter] = useState("ALL");
  const [cart, setCart] = useState<Array<{ item: any; qty: number }>>([]);

  // Customer info
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [trackedOrder, setTrackedOrder] = useState<any>(null);
  const [lookupInput, setLookupInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Review state
  const [revSent, setRevSent] = useState(false);
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState("");

  useEffect(() => {
    fetch("/api/branches")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          const list = d.branches || [];
          setBranches(list);
          const m = list.find((b: any) => b.code === initialBranch) || list[0];
          if (m) setBranchId(m.id);
        }
      });

    fetch("/api/menu")
      .then((r) => r.json())
      .then((d) => d.success && setMenuItems(d.items || []));

    try {
      const savedOrderNum = localStorage.getItem("sz_last_delivery_order");
      if (savedOrderNum) refreshTracked(savedOrderNum);
    } catch {}
  }, [initialBranch]);

  const refreshTracked = async (orderNumberOrPhone: string) => {
    const isOrder = orderNumberOrPhone.toUpperCase().startsWith("SZ-");
    const qs = isOrder ? `orderNumber=${encodeURIComponent(orderNumberOrPhone)}` : `phone=${encodeURIComponent(orderNumberOrPhone)}`;
    const res = await fetch(`/api/orders?${qs}`);
    const d = await res.json();
    if (d.success && d.orders?.[0]) {
      setTrackedOrder(d.orders[0]);
    }
  };

  useEffect(() => {
    if (!trackedOrder) return;
    const t = setInterval(() => refreshTracked(trackedOrder.orderNumber), 5000);
    return () => clearInterval(t);
  }, [trackedOrder]);

  const activeBranch = branches.find((b) => b.id === branchId);
  const subtotal = cart.reduce((s, c) => s + c.item.price * c.qty, 0);
  const deliveryFee = activeBranch?.deliveryFee || 35;

  const submitDeliveryOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchId || cart.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId,
          orderType: "DELIVERY",
          customerName,
          customerPhone,
          deliveryAddress,
          deliveryNotes,
          items: cart.map((c) => ({ menuItemId: c.item.id, quantity: c.qty })),
          addedBy: "DELIVERY_QR",
        }),
      });
      const d = await res.json();
      if (d.success && d.order) {
        setTrackedOrder(d.order);
        localStorage.setItem("sz_last_delivery_order", d.order.orderNumber);
        setCart([]);
      } else {
        alert(d.error || "تعذر إرسال الطلب");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { key: "NEW_PENDING", label: "تم استلام الطلب" },
    { key: "PREPARING", label: "جاري التجهيز بالمطبخ 🍳" },
    { key: "READY_TO_SERVE", label: "جاهز للتسليم للطيار" },
    { key: "OUT_FOR_DELIVERY", label: "خرج مع الطيار في الطريق 🛵" },
    { key: "COMPLETED", label: "تم التوصيل بنجاح ✅" },
  ];
  const currentStepIdx = trackedOrder ? steps.findIndex((s) => s.key === trackedOrder.status) : -1;

  return (
    <div className="min-h-screen bg-slate-50 pb-12" dir="rtl">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src="/shrimp-logo.jpg" alt="Shrimp Zone" className="w-10 h-10 rounded-xl border border-slate-200" />
            <div>
              <h1 className="text-sm font-black text-slate-900">دليفري شرمب زون السريع والتتبع اللحظي</h1>
              <p className="text-[11px] text-slate-500">اختر فرعك الأقرب وسجل بياناتك لمتابعة طلبك لحظة بلحظة</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              <input
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="تتبع برقم الطلب أو الموبايل..."
                className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-300 text-xs w-44"
              />
              <button
                type="button"
                onClick={() => lookupInput && refreshTracked(lookupInput)}
                className="p-2 rounded-xl bg-sky-600 text-white cursor-pointer"
              >
                <Search size={14} />
              </button>
            </div>
            <Link href="/" className="px-3 py-2 rounded-xl bg-slate-100 text-xs font-bold inline-flex items-center gap-1">
              <ArrowRight size={14} /> الرئيسية
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
        {/* Live Delivery Tracking Card */}
        {trackedOrder && (
          <div className="bg-white border-2 border-sky-300 rounded-3xl p-6 shadow-md space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-black">تتبع لحظي مباشر</span>
                <h2 className="text-lg font-black text-slate-900 mt-1">
                  طلب رقم <span className="font-mono text-sky-700">{trackedOrder.orderNumber}</span> • {trackedOrder.branch?.nameAr}
                </h2>
              </div>
              <div className="text-left">
                <div className="text-xs text-slate-500">الإجمالي شامل التوصيل</div>
                <div className="text-lg font-black text-orange-700">{trackedOrder.finalAmount} ج.م</div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {steps.map((s, idx) => {
                const done = idx <= currentStepIdx;
                return (
                  <div
                    key={s.key}
                    className={`p-3 rounded-2xl border text-center text-xs font-black ${
                      done ? "bg-sky-600 text-white border-sky-600" : "bg-slate-50 text-slate-400 border-slate-200"
                    }`}
                  >
                    {s.label}
                  </div>
                );
              })}
            </div>

            {trackedOrder.driverName && (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-black text-emerald-900 flex items-center gap-2">
                <Truck size={16} />
                <span>الطيار المسؤول: {trackedOrder.driverName} {trackedOrder.driverPhone && `(${trackedOrder.driverPhone})`}</span>
              </div>
            )}

            {!revSent && (
              <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2 items-center text-xs">
                <Star size={15} className="text-amber-500 fill-amber-500" />
                <span className="font-black">قيّم خدمة الدليفري:</span>
                <select value={revRating} onChange={(e) => setRevRating(Number(e.target.value))} className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-300 font-bold">
                  <option value={5}>5 نجوم</option>
                  <option value={4}>4 نجوم</option>
                  <option value={3}>3 نجوم</option>
                </select>
                <input
                  placeholder="تعليقك على التوصيل والأكل..."
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-300"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/reviews", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        branchId: trackedOrder.branchId,
                        orderId: trackedOrder.id,
                        orderNumber: trackedOrder.orderNumber,
                        orderType: "DELIVERY",
                        customerName: trackedOrder.customerName || "عميل دليفري",
                        rating: revRating,
                        comment: revComment,
                      }),
                    });
                    setRevSent(true);
                  }}
                  className="px-4 py-1.5 rounded-lg bg-slate-900 text-white font-black cursor-pointer"
                >
                  إرسال التقييم
                </button>
              </div>
            )}
          </div>
        )}

        {/* Menu + Delivery Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {MENU_CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setCatFilter(c.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black border cursor-pointer ${
                    catFilter === c.key ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {menuItems
              .filter((m) => (catFilter === "ALL" ? true : m.category === catFilter))
              .map((item) => (
              <div key={item.id} className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs flex flex-col justify-between">
                <div className="h-36 bg-slate-100 relative">
                  <img src={item.imageUrl || "/images/menu/bucket.jpg"} alt={item.nameAr} className="w-full h-full object-cover" />
                  <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-lg bg-slate-900/85 text-white text-xs font-black">
                    {item.price} ج.م
                  </span>
                </div>
                <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div className="text-sm font-black text-slate-900">{item.nameAr}</div>
                  <button
                    type="button"
                    onClick={() =>
                      setCart((p) => {
                        const ex = p.find((x) => x.item.id === item.id);
                        return ex ? p.map((x) => (x.item.id === item.id ? { ...x, qty: x.qty + 1 } : x)) : [...p, { item, qty: 1 }];
                      })
                    }
                    className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>إضافة لأوردر الدليفري</span>
                  </button>
                </div>
              </div>
            ))}
            </div>
          </div>

          <form onSubmit={submitDeliveryOrder} className="lg:col-span-5 bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-sm space-y-3.5 h-fit sticky top-20 text-xs">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <ShoppingCart size={18} className="text-sky-600" />
              <span>بيانات التوصيل وسلة الدليفري</span>
            </h3>

            <div>
              <label className="block font-bold text-slate-700 mb-1">اختر الفرع الأقرب لعنوانك</label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-black"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.nameAr} (رسوم توصيل: {b.deliveryFee} ج.م)</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="اسم العميل *"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
              />
              <input
                required
                dir="ltr"
                placeholder="رقم الموبايل *"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-right font-bold"
              />
            </div>

            <input
              required
              placeholder="العنوان بالتفصيل (الشارع، العقار، الدور، الشقة) *"
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
            />
            <input
              placeholder="ملاحظات التوصيل..."
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
            />

            <div className="space-y-1.5 border-t border-slate-100 pt-2">
              {cart.map((c) => (
                <div key={c.item.id} className="flex items-center justify-between bg-slate-50 p-2 rounded-xl">
                  <span className="font-bold">{c.item.nameAr} × {c.qty}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCart((p) => p.map((x) => (x.item.id === c.item.id ? { ...x, qty: x.qty - 1 } : x)).filter((x) => x.qty > 0))
                      }
                      className="p-1 rounded bg-white border border-slate-300 cursor-pointer"
                    >
                      <Minus size={11} />
                    </button>
                    <span className="font-black text-sky-700">{c.item.price * c.qty} ج.م</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1 pt-2 border-t border-slate-200 font-bold">
              <div className="flex justify-between"><span>المجموع:</span><span>{subtotal} ج.م</span></div>
              <div className="flex justify-between"><span>خدمة التوصيل:</span><span>{deliveryFee} ج.م</span></div>
              <div className="flex justify-between text-base font-black text-orange-700">
                <span>الإجمالي المستحق:</span><span>{subtotal + (cart.length > 0 ? deliveryFee : 0)} ج.م</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || cart.length === 0}
              className="w-full py-3.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-black text-sm cursor-pointer disabled:opacity-40"
            >
              {submitting ? "جاري إرسال طلبك..." : "تأكيد طلب الدليفري والبدء بالتتبع"}
            </button>
          </form>
        </div>

        <OrcaSignature compact />
      </main>
    </div>
  );
}

export default function DeliveryPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center font-bold">جاري التحميل...</div>}>
      <DeliveryInner />
    </Suspense>
  );
}

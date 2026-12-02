"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  QrCode,
  Plus,
  Minus,
  ShoppingBag,
  Receipt,
  CheckCircle2,
  ChefHat,
  ArrowRight,
  Star,
} from "lucide-react";
import OrcaSignature from "@/components/OrcaSignature";

function DineInOrderInner() {
  const searchParams = useSearchParams();
  const initialBranchCode = searchParams.get("branch") || "";
  const initialTable = searchParams.get("table") || "";

  const [branches, setBranches] = useState<any[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState("");
  const [tableInput, setTableInput] = useState(initialTable);
  const [confirmedTable, setConfirmedTable] = useState<string>("");
  const [activeOrder, setActiveOrder] = useState<any>(null);

  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [catFilter, setCatFilter] = useState("ALL");
  const [cart, setCart] = useState<Array<{ item: any; qty: number; notes: string }>>([]);
  const [orderNotes, setOrderNotes] = useState("");
  const [billMethod, setBillMethod] = useState("CASH");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Review after meal
  const [revName, setRevName] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState("");
  const [revSent, setRevSent] = useState(false);

  useEffect(() => {
    fetch("/api/branches")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          const list = d.branches || [];
          setBranches(list);
          const match = list.find((b: any) => b.code === initialBranchCode) || list[0];
          if (match) setSelectedBranchId(match.id);
        }
      });

    fetch("/api/menu")
      .then((r) => r.json())
      .then((d) => d.success && setMenuItems(d.items || []));
  }, [initialBranchCode]);

  const loadTableStatus = async (branchId: string, tbl: string) => {
    if (!branchId || !tbl) return;
    const res = await fetch(`/api/tables?branchId=${branchId}&tableNumber=${encodeURIComponent(tbl)}`);
    const d = await res.json();
    if (d.success) {
      setActiveOrder(d.activeOrder || null);
    }
  };

  useEffect(() => {
    if (!selectedBranchId || !confirmedTable) return;
    loadTableStatus(selectedBranchId, confirmedTable);
    const timer = setInterval(() => loadTableStatus(selectedBranchId, confirmedTable), 5000);
    return () => clearInterval(timer);
  }, [selectedBranchId, confirmedTable]);

  const confirmTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableInput.trim()) return;
    setConfirmedTable(tableInput.trim());
    loadTableStatus(selectedBranchId, tableInput.trim());
  };

  const addItem = (item: any) => {
    setFeedback(null);
    setCart((prev) => {
      const ex = prev.find((c) => c.item.id === item.id);
      if (ex) return prev.map((c) => (c.item.id === item.id ? { ...c, qty: c.qty + 1 } : c));
      return [...prev, { item, qty: 1, notes: "" }];
    });
  };

  const sendTableOrder = async () => {
    if (!confirmedTable || cart.length === 0) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId: selectedBranchId,
          orderType: "DINE_IN",
          tableNumber: confirmedTable,
          items: cart.map((c) => ({ menuItemId: c.item.id, quantity: c.qty, notes: c.notes })),
          notes: orderNotes,
          addedBy: "CUSTOMER_QR",
        }),
      });
      const d = await res.json();
      if (d.success) {
        setFeedback(d.message);
        setCart([]);
        setOrderNotes("");
        setActiveOrder(d.order);
      } else {
        setFeedback(d.error || "تعذر إرسال الطلب");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const requestBill = async () => {
    if (!activeOrder) return;
    const res = await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: activeOrder.id,
        action: "REQUEST_BILL",
        billPaymentMethod: billMethod,
      }),
    });
    const d = await res.json();
    if (d.success) {
      setFeedback("✅ تم إرسال طلب الشيك للكاشير والويتر فوراً!");
      loadTableStatus(selectedBranchId, confirmedTable);
    }
  };

  // Step 1: Enter Table Number Screen (Soulmate Proven Flow!)
  if (!confirmedTable) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-6" dir="rtl">
        <div className="max-w-md w-full mx-auto my-auto space-y-5">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-orange-600">
            <ArrowRight size={15} />
            <span>العودة للرئيسية</span>
          </Link>

          <form
            onSubmit={confirmTable}
            className="bg-white border-2 border-slate-200 rounded-3xl p-7 shadow-xl space-y-5 text-center"
          >
            <img src="/shrimp-logo.jpg" alt="Shrimp Zone" className="w-16 h-16 mx-auto rounded-2xl border border-slate-200" />
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-xs font-black">
                <QrCode size={14} />
                <span>طلب طاولة الصالة (QR Table)</span>
              </div>
              <h1 className="text-xl font-black text-slate-900 pt-1">أهلاً بك في شرمب زون! 🦐</h1>
              <p className="text-xs text-slate-500">اختر الفرع واكتب رقم الترابيزة اللي قدامك عشان تفتح المنيو وتطلب أو تزود أصناف</p>
            </div>

            <div className="space-y-3 text-right">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الفرع</label>
                <select
                  value={selectedBranchId}
                  onChange={(e) => setSelectedBranchId(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl bg-slate-50 border border-slate-300 text-sm font-black"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.nameAr}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">رقم الترابيزة</label>
                <input
                  type="text"
                  required
                  value={tableInput}
                  onChange={(e) => setTableInput(e.target.value)}
                  placeholder="مثال: 1 أو 5 أو VIP-1"
                  className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border-2 border-orange-300 text-center text-xl font-black focus:outline-none focus:border-orange-600"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-black text-sm shadow-lg shadow-orange-600/20 cursor-pointer transition"
            >
              دخول المنيو وفتح الترابيزة
            </button>
          </form>
        </div>

        <OrcaSignature compact />
      </div>
    );
  }

  const filtered = menuItems.filter((m) => (catFilter === "ALL" ? true : m.category === catFilter));
  const cartTotal = cart.reduce((s, c) => s + c.item.price * c.qty, 0);

  return (
    <div className="min-h-screen bg-slate-50 pb-12" dir="rtl">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src="/shrimp-logo.jpg" alt="Shrimp Zone" className="w-10 h-10 rounded-xl border border-slate-200" />
            <div>
              <div className="text-sm font-black text-slate-900">
                ترابيزة رقم <span className="text-orange-600 font-mono">#{confirmedTable}</span>
              </div>
              <div className="text-[11px] text-slate-500">
                {branches.find((b) => b.id === selectedBranchId)?.nameAr}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmedTable("")}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer"
          >
            تغيير الترابيزة
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Menu Side */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {[
              { k: "ALL", l: "الكل" },
              { k: "BUCKETS", l: "جرادل السي فود" },
              { k: "TRAYS", l: "الصواني" },
              { k: "TAGINES", l: "الطواجن" },
              { k: "SANDWICHES", l: "الساندوتشات" },
              { k: "PASTA_RICE", l: "باستا وأرز" },
              { k: "SOUPS_SALADS", l: "ملوخية وشوربة" },
              { k: "DRINKS", l: "مشروبات" },
            ].map((t) => (
              <button
                key={t.k}
                type="button"
                onClick={() => setCatFilter(t.k)}
                className={`px-3 py-2 rounded-xl text-xs font-black border cursor-pointer ${
                  catFilter === t.k ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200"
                }`}
              >
                {t.l}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filtered.map((item) => (
              <div key={item.id} className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs flex flex-col justify-between">
                <div className="h-36 bg-slate-100 relative">
                  <img src={item.imageUrl || "/images/menu/bucket.jpg"} alt={item.nameAr} className="w-full h-full object-cover" />
                  <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-lg bg-slate-900/85 text-white text-xs font-black">
                    {item.price} ج.م
                  </span>
                </div>
                <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-black text-slate-900">{item.nameAr}</h3>
                    {item.description && <p className="text-[11px] text-slate-500 mt-0.5">{item.description}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => addItem(item)}
                    className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>إضافة لطاولة #{confirmedTable}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cart + Live Table Open Check Column */}
        <div className="lg:col-span-4 space-y-5">
          {feedback && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              {feedback}
            </div>
          )}

          {/* New Items Cart */}
          <div className="bg-white border-2 border-orange-200 rounded-3xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <ShoppingBag size={16} className="text-orange-600" />
              <span>{activeOrder ? "إضافة أصناف جديدة للفاتورة" : "طلب جديد للترابيزة"}</span>
            </h3>

            {cart.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">أضف أصنافاً من المنيو</p>
            ) : (
              <div className="space-y-2">
                {cart.map((c) => (
                  <div key={c.item.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-black">{c.item.nameAr}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setCart((p) =>
                              p.map((x) => (x.item.id === c.item.id ? { ...x, qty: x.qty - 1 } : x)).filter((x) => x.qty > 0)
                            )
                          }
                          className="p-1 rounded bg-white border border-slate-300 cursor-pointer"
                        >
                          <Minus size={11} />
                        </button>
                        <span className="font-black">{c.qty}</span>
                        <button
                          type="button"
                          onClick={() => addItem(c.item)}
                          className="p-1 rounded bg-orange-600 text-white cursor-pointer"
                        >
                          <Plus size={11} />
                        </button>
                      </div>
                    </div>
                    <input
                      placeholder="ملاحظة للصنف (مثال: بدون شطة)"
                      value={c.notes}
                      onChange={(e) =>
                        setCart((p) => p.map((x) => (x.item.id === c.item.id ? { ...x, notes: e.target.value } : x)))
                      }
                      className="w-full px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px]"
                    />
                  </div>
                ))}
                <input
                  placeholder="ملاحظة عامة للمطبخ..."
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs"
                />
                <div className="flex justify-between font-black text-sm pt-1">
                  <span>قيمة الإضافة:</span>
                  <span className="text-orange-700">{cartTotal} ج.م</span>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={sendTableOrder}
                  className="w-full py-3 rounded-xl bg-slate-900 hover:bg-orange-600 text-white text-xs font-black cursor-pointer"
                >
                  {submitting ? "جاري الإرسال..." : activeOrder ? "تأكيد وإضافة للفاتورة" : "إرسال الطلب للمطبخ"}
                </button>
              </div>
            )}
          </div>

          {/* Active Table Check + Request Bill */}
          {activeOrder && (
            <div className="bg-white border-2 border-sky-200 rounded-3xl p-5 shadow-sm space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <div className="font-black text-slate-900 flex items-center gap-1.5">
                    <Receipt size={15} className="text-sky-600" />
                    <span>فاتورة الترابيزة المفتوحة</span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500">{activeOrder.orderNumber}</div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-800 font-black text-[10px]">
                  {activeOrder.status === "NEW_PENDING"
                    ? "تم الإرسال"
                    : activeOrder.status === "PREPARING"
                    ? "المطبخ يجهز 🍳"
                    : activeOrder.status === "READY_TO_SERVE"
                    ? "جاهز للتقديم ✅"
                    : activeOrder.status}
                </span>
              </div>

              <div className="space-y-1.5">
                {activeOrder.items?.map((it: any) => (
                  <div key={it.id} className="flex justify-between">
                    <span className="font-bold">
                      {it.itemName} × {it.quantity}
                    </span>
                    <span className="font-black">{it.total} ج.م</span>
                  </div>
                ))}
              </div>

              <div className="flex justify-between text-base font-black pt-2 border-t border-slate-200">
                <span>إجمالي الشيك الحالي:</span>
                <span className="text-orange-700">{activeOrder.finalAmount} ج.م</span>
              </div>

              {!activeOrder.billRequested ? (
                <div className="space-y-2 pt-1">
                  <select
                    value={billMethod}
                    onChange={(e) => setBillMethod(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                  >
                    <option value="CASH">حساب كاش على الترابيزة</option>
                    <option value="CARD">دفع بالفيزا (POS ماكينة)</option>
                    <option value="INSTAPAY">إنستاباي / محفظة إلكترونية</option>
                  </select>
                  <button
                    type="button"
                    onClick={requestBill}
                    className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-black cursor-pointer"
                  >
                    طلب الشيك والحساب الآن 🧾
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-black text-center">
                  ⏳ تم طلب الشيك ({activeOrder.billPaymentMethod}) — الويتر في طريقه إليك!
                </div>
              )}

              {/* Quick Table Review */}
              {!revSent && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="font-black text-slate-800 flex items-center gap-1">
                    <Star size={13} className="text-amber-500 fill-amber-500" />
                    <span>قيّم تجربتك على الترابيزة</span>
                  </div>
                  <input
                    placeholder="اسمك"
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200"
                  />
                  <textarea
                    rows={2}
                    placeholder="رأيك يهمنا..."
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!revName.trim()) return;
                      await fetch("/api/reviews", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          branchId: selectedBranchId,
                          orderId: activeOrder.id,
                          orderNumber: activeOrder.orderNumber,
                          orderType: "DINE_IN",
                          customerName: revName,
                          rating: revRating,
                          comment: revComment,
                        }),
                      });
                      setRevSent(true);
                    }}
                    className="w-full py-2 rounded-xl bg-slate-900 text-white font-black cursor-pointer"
                  >
                    إرسال التقييم
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function DineInOrderPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center font-bold">جاري التحميل...</div>}>
      <DineInOrderInner />
    </Suspense>
  );
}

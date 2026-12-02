"use client";

import React, { useEffect, useRef, useState } from "react";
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
  ChefHat,
  Eye,
  Printer,
  Phone,
  MapPin,
  XCircle,
  Flame,
  ChevronDown,
  ChevronUp,
  Volume2,
  VolumeX,
} from "lucide-react";
import OrcaSignature from "@/components/OrcaSignature";
import PwaInstallButton from "@/components/PwaInstallButton";
import { MENU_CATEGORIES } from "@/lib/categories";
import { unlockNotificationAudio, playNewOrderChime, playBillRequestChime } from "@/lib/sound";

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
  const [deliveryAddr, setDeliveryAddr] = useState("");
  const [payMethod, setPayMethod] = useState("CASH");
  const [driverInputs, setDriverInputs] = useState<Record<string, { name: string; phone: string }>>({});
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [queueFilter, setQueueFilter] = useState<"ALL" | "NEW_PENDING" | "PREPARING" | "READY_OUT">("ALL");
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(true);
  const seenOrderIdsRef = useRef<Set<string>>(new Set());
  const seenBillIdsRef = useRef<Set<string>>(new Set());
  const initialOrdersSyncedRef = useRef(false);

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

  const loadPosData = async (bId: string) => {
    if (!bId) return;
    const [oRes, fRes] = await Promise.all([
      fetch(`/api/orders?branchId=${bId}`),
      fetch(`/api/finance?branchId=${bId}`),
    ]);
    const [oData, fData] = await Promise.all([oRes.json(), fRes.json()]);
    if (oData.success) {
      const list = oData.orders || [];
      const activeList = list.filter((o: any) => o.status !== "COMPLETED" && o.status !== "CANCELLED");

      if (!initialOrdersSyncedRef.current) {
        activeList.forEach((o: any) => {
          seenOrderIdsRef.current.add(o.id);
          if (o.billRequested) seenBillIdsRef.current.add(o.id);
        });
        initialOrdersSyncedRef.current = true;
      } else {
        const newlyArrived = activeList.filter((o: any) => !seenOrderIdsRef.current.has(o.id));
        const newBills = activeList.filter((o: any) => o.billRequested && !seenBillIdsRef.current.has(o.id));
        activeList.forEach((o: any) => {
          seenOrderIdsRef.current.add(o.id);
          if (o.billRequested) seenBillIdsRef.current.add(o.id);
        });

        if (newlyArrived.length > 0) {
          if (soundEnabledRef.current) playNewOrderChime();
          setActionMsg(`🔔 وصل طلب جديد للفرع: ${newlyArrived.map((x: any) => x.orderNumber).join("، ")}`);
        } else if (newBills.length > 0) {
          if (soundEnabledRef.current) playBillRequestChime();
          setActionMsg(`🧾 طلب شيك جديد: ${newBills.map((x: any) => `طاولة #${x.tableNumber || x.orderNumber}`).join("، ")}`);
        }
      }

      setOrders(list);
    }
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
        deliveryAddress: orderType === "DELIVERY" ? deliveryAddr : undefined,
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
      setDeliveryAddr("");
      setActionMsg(d.message);
      loadPosData(branchId);
    } else {
      alert(d.error || "تعذر تسجيل الطلب");
    }
  };

  const runOrderAction = async (payload: any) => {
    setActionMsg(null);
    const res = await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, cashierName: staff?.name }),
    });
    const d = await res.json();
    if (d.success) {
      if (d.message) setActionMsg(d.message);
      await loadPosData(branchId);
    } else {
      alert(d.error || "حدث خطأ أثناء تنفيذ الإجراء");
    }
  };

  const printReceipt = (ord: any) => {
    const bName = branches.find((b) => b.id === branchId)?.nameAr || "شرمب زون";
    const win = window.open("", "_blank", "width=420,height=680");
    if (!win) return;
    const rowsHtml = (ord.items || [])
      .map(
        (it: any) => `
        <tr>
          <td style="padding:5px 0;font-weight:700;">${it.itemName}${it.notes ? `<br/><small style="color:#64748b;">ملاحظة: ${it.notes}</small>` : ""}</td>
          <td style="text-align:center;">${it.quantity}</td>
          <td style="text-align:left;font-weight:700;">${it.total} ج.م</td>
        </tr>`
      )
      .join("");
    win.document.write(`
      <html lang="ar" dir="rtl"><head><title>${ord.orderNumber}</title>
      <style>body{font-family:Tahoma,Arial,sans-serif;padding:16px;color:#0f172a;font-size:12px;}h2{margin:0;text-align:center;}table{width:100%;border-collapse:collapse;margin:10px 0;}th,td{border-bottom:1px dashed #cbd5e1;}@media print{button{display:none;}}</style></head>
      <body>
        <h2>🦐 شرمب زون • Shrimp Zone</h2>
        <div style="text-align:center;color:#475569;margin-bottom:8px;">${bName} • تيك أواي & دليفري: 15911</div>
        <hr/>
        <div><strong>رقم الطلب:</strong> ${ord.orderNumber} (تذكرة يومية #${ord.dailyTicketNo})</div>
        <div><strong>النوع:</strong> ${ord.orderType === "DINE_IN" ? `طاولة #${ord.tableNumber}` : ord.orderType === "DELIVERY" ? "دليفري 🛵" : "تيك أواي 🛍️"}</div>
        <div><strong>التاريخ:</strong> ${new Date(ord.createdAt).toLocaleString("ar-EG")}</div>
        ${ord.customerName ? `<div><strong>العميل:</strong> ${ord.customerName} ${ord.customerPhone ? `(${ord.customerPhone})` : ""}</div>` : ""}
        ${ord.deliveryAddress ? `<div><strong>العنوان:</strong> ${ord.deliveryAddress}</div>` : ""}
        ${ord.notes || ord.deliveryNotes ? `<div><strong>ملاحظات:</strong> ${ord.notes || ""} ${ord.deliveryNotes || ""}</div>` : ""}
        <table><thead><tr><th style="text-align:right;">الصنف</th><th>ك</th><th style="text-align:left;">السعر</th></tr></thead><tbody>${rowsHtml}</tbody></table>
        <div>المجموع الفرعي: <strong>${ord.subtotal} ج.م</strong></div>
        ${ord.deliveryFee > 0 ? `<div>خدمة التوصيل: <strong>${ord.deliveryFee} ج.م</strong></div>` : ""}
        <div style="font-size:15px;margin-top:6px;">الإجمالي النهائي: <strong>${ord.finalAmount} ج.م</strong> (${ord.paymentStatus === "PAID" ? "مدفوع" : "تحصيل عند التسليم"})</div>
        <hr/>
        <button onclick="window.print()" style="width:100%;padding:10px;background:#0f172a;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">🖨️ طباعة الفاتورة</button>
      </body></html>`);
    win.document.close();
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
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              soundEnabledRef.current = next;
              if (next) {
                unlockNotificationAudio();
                playNewOrderChime();
              }
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1 cursor-pointer border ${
              soundEnabled ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-slate-100 text-slate-500 border-slate-300"
            }`}
          >
            {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            <span>{soundEnabled ? "الجرس شغال 🔔" : "صامت"}</span>
          </button>
          <Link href="/kds" className="px-3 py-1.5 rounded-xl bg-orange-50 text-orange-700 border border-orange-200 text-xs font-black inline-flex items-center gap-1">
            <ChefHat size={14} /> شاشة المطبخ KDS
          </Link>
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              {orderType === "DINE_IN" && (
                <input placeholder="رقم الترابيزة" value={tableNo} onChange={(e) => setTableNo(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold" />
              )}
              <input placeholder="اسم العميل (اختياري)" value={custName} onChange={(e) => setCustName(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300" />
              <input placeholder="الموبايل" value={custPhone} onChange={(e) => setCustPhone(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300" />
              {orderType === "DELIVERY" && (
                <input placeholder="عنوان التوصيل بالتفصيل..." value={deliveryAddr} onChange={(e) => setDeliveryAddr(e.target.value)} className="sm:col-span-3 px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold" />
              )}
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

        {/* Right: Active Branch Checks & Order Workflow Queue */}
        <div className="lg:col-span-5 space-y-3">
          <div className="bg-white border border-slate-200 rounded-3xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">الشيكات المفتوحة وطلبات الفرع ({activeQueue.length})</h3>
              <button type="button" onClick={() => loadPosData(branchId)} className="p-1.5 rounded-xl bg-slate-100 cursor-pointer"><RefreshCw size={13} /></button>
            </div>

            {actionMsg && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between">
                <span>{actionMsg}</span>
                <button type="button" onClick={() => setActionMsg(null)} className="font-black cursor-pointer">×</button>
              </div>
            )}

            <div className="flex flex-wrap gap-1 text-[11px]">
              {[
                { k: "ALL", l: `الكل (${activeQueue.length})` },
                { k: "NEW_PENDING", l: `انتظار (${activeQueue.filter((o) => o.status === "NEW_PENDING").length})` },
                { k: "PREPARING", l: `بالمطبخ (${activeQueue.filter((o) => o.status === "PREPARING").length})` },
                { k: "READY_OUT", l: `جاهز/طيار (${activeQueue.filter((o) => o.status === "READY_TO_SERVE" || o.status === "OUT_FOR_DELIVERY").length})` },
              ].map((tab) => (
                <button
                  key={tab.k}
                  type="button"
                  onClick={() => setQueueFilter(tab.k as any)}
                  className={`px-2.5 py-1 rounded-lg font-black cursor-pointer ${
                    queueFilter === tab.k ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {tab.l}
                </button>
              ))}
            </div>

            <div className="space-y-3 max-h-[620px] overflow-y-auto">
              {activeQueue
                .filter((o) => {
                  if (queueFilter === "NEW_PENDING") return o.status === "NEW_PENDING";
                  if (queueFilter === "PREPARING") return o.status === "PREPARING";
                  if (queueFilter === "READY_OUT") return o.status === "READY_TO_SERVE" || o.status === "OUT_FOR_DELIVERY";
                  return true;
                })
                .map((ord) => {
                  const isExpanded = expandedOrderId === ord.id;
                  const statusBadge =
                    ord.status === "NEW_PENDING"
                      ? { label: "طلب جديد • بانتظار المطبخ", cls: "bg-amber-100 text-amber-900 border-amber-200" }
                      : ord.status === "PREPARING"
                      ? { label: "قيد التجهيز بالمطبخ 🔥", cls: "bg-orange-100 text-orange-900 border-orange-200" }
                      : ord.status === "READY_TO_SERVE"
                      ? { label: "جاهز للتسليم ✅", cls: "bg-emerald-100 text-emerald-900 border-emerald-200" }
                      : { label: "مع الطيار في الطريق 🛵", cls: "bg-sky-100 text-sky-900 border-sky-200" };

                  return (
                    <div key={ord.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2.5">
                      {/* Clickable Card Top Header */}
                      <div
                        onClick={() => setExpandedOrderId(isExpanded ? null : ord.id)}
                        className="flex flex-wrap items-center justify-between gap-2 cursor-pointer select-none"
                      >
                        <div>
                          <div className="font-black text-slate-900 flex items-center gap-1.5">
                            <span className="font-mono text-sky-700">{ord.orderNumber}</span>
                            <span>•</span>
                            <span>
                              {ord.orderType === "DINE_IN" ? `طاولة #${ord.tableNumber}` : ord.orderType === "DELIVERY" ? "دليفري 🛵" : "تيك أواي 🛍️"}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${statusBadge.cls}`}>
                              {statusBadge.label}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              <Clock size={10} className="inline ml-0.5" />
                              {new Date(ord.createdAt).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}
                            </span>
                          </div>
                        </div>

                        <div className="text-left flex items-center gap-2">
                          <div>
                            <div className="font-black text-sm text-orange-700">{ord.finalAmount} ج.م</div>
                            <div className="text-[10px] text-slate-500 font-bold">{ord.items?.length || 0} أصناف</div>
                          </div>
                          <span className="p-1.5 rounded-lg bg-white border border-slate-300 text-slate-700">
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </span>
                        </div>
                      </div>

                      {ord.billRequested && (
                        <div className="p-2 rounded-xl bg-rose-100 text-rose-800 font-black text-[11px]">
                          🧾 العميل طلب الشيك ({ord.billPaymentMethod})!
                        </div>
                      )}

                      {/* Quick Preview Line */}
                      {!isExpanded && (
                        <div className="text-[11px] text-slate-600 line-clamp-2">
                          {ord.customerName && <strong className="text-slate-800 ml-1">{ord.customerName}:</strong>}
                          {ord.items?.map((it: any) => `${it.itemName}×${it.quantity}`).join("، ")}
                        </div>
                      )}

                      {/* Expanded Full Order Details Drawer */}
                      {isExpanded && (
                        <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5 text-[11px]">
                          {(ord.customerName || ord.customerPhone || ord.deliveryAddress || ord.notes || ord.deliveryNotes) && (
                            <div className="space-y-1 pb-2 border-b border-slate-100">
                              {ord.customerName && (
                                <div className="font-black text-slate-900">👤 العميل: {ord.customerName}</div>
                              )}
                              {ord.customerPhone && (
                                <div className="flex items-center gap-2 font-bold text-sky-700">
                                  <Phone size={12} />
                                  <a href={`tel:${ord.customerPhone}`} className="underline font-mono">{ord.customerPhone}</a>
                                </div>
                              )}
                              {ord.deliveryAddress && (
                                <div className="flex items-start gap-1.5 text-slate-700 font-bold">
                                  <MapPin size={12} className="text-orange-600 shrink-0 mt-0.5" />
                                  <span>{ord.deliveryAddress}</span>
                                </div>
                              )}
                              {(ord.deliveryNotes || ord.notes) && (
                                <div className="p-2 rounded-lg bg-amber-50 text-amber-900 font-bold">
                                  📝 ملاحظات: {ord.deliveryNotes || ""} {ord.notes || ""}
                                </div>
                              )}
                            </div>
                          )}

                          <div className="space-y-1">
                            <div className="font-black text-slate-700">تفاصيل الأصناف:</div>
                            {(ord.items || []).map((it: any) => (
                              <div key={it.id} className="flex justify-between items-center py-1 border-b border-slate-100 last:border-0">
                                <div>
                                  <span className="font-bold text-slate-900">{it.itemName} × {it.quantity}</span>
                                  {it.notes && <div className="text-[10px] text-orange-700">• {it.notes}</div>}
                                </div>
                                <span className="font-black text-slate-800">{it.total} ج.م</span>
                              </div>
                            ))}
                          </div>

                          <div className="pt-1.5 border-t border-slate-200 space-y-0.5 text-[11px]">
                            <div className="flex justify-between text-slate-600"><span>المجموع الفرعي:</span><span>{ord.subtotal} ج.م</span></div>
                            {ord.deliveryFee > 0 && (
                              <div className="flex justify-between text-slate-600"><span>رسوم التوصيل:</span><span>{ord.deliveryFee} ج.م</span></div>
                            )}
                            <div className="flex justify-between font-black text-xs text-orange-700"><span>الإجمالي النهائي:</span><span>{ord.finalAmount} ج.م</span></div>
                          </div>
                        </div>
                      )}

                      {/* Direct Workflow Actions: Kitchen Dispatch -> Ready -> Driver -> Settle -> Print */}
                      <div className="grid grid-cols-2 gap-1.5">
                        {ord.status === "NEW_PENDING" && (
                          <button
                            type="button"
                            onClick={() => runOrderAction({ orderId: ord.id, action: "SEND_TO_KITCHEN" })}
                            className="col-span-2 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-black flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Flame size={14} /> اعتماد وتحويل للمطبخ KDS الآن
                          </button>
                        )}

                        {ord.status === "PREPARING" && (
                          <button
                            type="button"
                            onClick={() => runOrderAction({ orderId: ord.id, action: "MARK_READY" })}
                            className="col-span-2 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <ChefHat size={14} /> تأكيد جاهزية الأوردر من المطبخ ✅
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setExpandedOrderId(isExpanded ? null : ord.id)}
                          className="py-1.5 rounded-xl bg-white border border-slate-300 text-slate-800 font-black flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Eye size={13} /> {isExpanded ? "إخفاء التفاصيل" : "عرض التفاصيل"}
                        </button>

                        <button
                          type="button"
                          onClick={() => printReceipt(ord)}
                          className="py-1.5 rounded-xl bg-white border border-slate-300 text-slate-800 font-black flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Printer size={13} /> طباعة الفاتورة
                        </button>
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
                            onClick={() =>
                              runOrderAction({
                                orderId: ord.id,
                                status: "OUT_FOR_DELIVERY",
                                driverName: driverInputs[ord.id]?.name || "طيار الفرع",
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-black cursor-pointer"
                          >
                            خروج طيار 🛵
                          </button>
                        </div>
                      )}

                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => runOrderAction({ orderId: ord.id, action: "SETTLE", paymentMethod: payMethod })}
                          className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 size={13} /> تحصيل وإغلاق الفاتورة
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`هل أنت متأكد من إلغاء الطلب ${ord.orderNumber}؟`)) {
                              runOrderAction({ orderId: ord.id, action: "CANCEL" });
                            }
                          }}
                          title="إلغاء الطلب"
                          className="px-2.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-black cursor-pointer"
                        >
                          <XCircle size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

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
  UserCheck,
  ShieldCheck,
  Mail,
  Phone,
  LogOut,
  KeyRound,
  Lock,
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

  // Verified Customer Auth State
  const [customer, setCustomer] = useState<any>(null);
  const [authMode, setAuthMode] = useState<"LOGIN" | "REGISTER" | "OTP">("REGISTER");
  const [authMsg, setAuthMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Register / Login Inputs
  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regAddress, setRegAddress] = useState("");
  const [verifyChannel, setVerifyChannel] = useState<"EMAIL" | "PHONE_OTP">("EMAIL");

  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // OTP Step
  const [otpPhone, setOtpPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [fallbackOtpHint, setFallbackOtpHint] = useState<string | null>(null);

  // Checkout fields (auto-filled when logged in)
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
          if (m) setBranchId((prev) => prev || m.id);
        }
      });

    fetch("/api/menu")
      .then((r) => r.json())
      .then((d) => d.success && setMenuItems(d.items || []));

    try {
      const savedCust = localStorage.getItem("sz_customer");
      if (savedCust) {
        const parsed = JSON.parse(savedCust);
        setCustomer(parsed);
        if (parsed.defaultAddress) setDeliveryAddress(parsed.defaultAddress);
        if (parsed.defaultBranchId) setBranchId(parsed.defaultBranchId);
        // Refresh customer profile & orders silently
        fetch(`/api/customers/auth?id=${parsed.id}`)
          .then((r) => r.json())
          .then((d) => {
            if (d.success && d.customer) {
              setCustomer(d.customer);
              localStorage.setItem("sz_customer", JSON.stringify(d.customer));
            }
          })
          .catch(() => {});
      }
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

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthMsg(null);
    setFallbackOtpHint(null);
    try {
      const res = await fetch("/api/customers/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REGISTER",
          name: regName,
          phone: regPhone,
          email: regEmail,
          password: regPassword,
          defaultAddress: regAddress,
          defaultBranchId: branchId,
          verifyChannel,
        }),
      });
      const d = await res.json();
      if (d.success && d.requiresOtp) {
        setOtpPhone(d.phone);
        setFallbackOtpHint(d.fallbackOtp || null);
        setAuthMode("OTP");
        setAuthMsg({ type: "ok", text: d.message });
      } else {
        setAuthMsg({ type: "err", text: d.error || "تعذر التسجيل" });
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthMsg(null);
    try {
      const res = await fetch("/api/customers/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "VERIFY_OTP", phone: otpPhone, otpCode }),
      });
      const d = await res.json();
      if (d.success && d.customer) {
        setCustomer(d.customer);
        localStorage.setItem("sz_customer", JSON.stringify(d.customer));
        if (d.customer.defaultAddress) setDeliveryAddress(d.customer.defaultAddress);
        setAuthMsg({ type: "ok", text: d.message });
        setFallbackOtpHint(null);
      } else {
        setAuthMsg({ type: "err", text: d.error || "كود التحقق غير صحيح" });
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthMsg(null);
    setFallbackOtpHint(null);
    try {
      const res = await fetch("/api/customers/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "LOGIN", identifier: loginIdentifier, password: loginPassword }),
      });
      const d = await res.json();
      if (d.success && d.requiresOtp) {
        setOtpPhone(d.phone);
        setFallbackOtpHint(d.fallbackOtp || null);
        setAuthMode("OTP");
        setAuthMsg({ type: "ok", text: d.message });
      } else if (d.success && d.customer) {
        setCustomer(d.customer);
        localStorage.setItem("sz_customer", JSON.stringify(d.customer));
        if (d.customer.defaultAddress) setDeliveryAddress(d.customer.defaultAddress);
        if (d.customer.defaultBranchId) setBranchId(d.customer.defaultBranchId);
        setAuthMsg(null);
      } else {
        setAuthMsg({ type: "err", text: d.error || "تعذر تسجيل الدخول" });
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const logoutCustomer = () => {
    localStorage.removeItem("sz_customer");
    setCustomer(null);
    setAuthMsg(null);
  };

  const submitDeliveryOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer || !customer.isVerified) {
      document.getElementById("customer-auth-box")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (!branchId || cart.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId,
          orderType: "DELIVERY",
          customerId: customer.id,
          customerName: customer.name,
          customerPhone: customer.phone,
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
              <p className="text-[11px] text-slate-500">حساب موثق (OTP / إيميل) لحماية الطلبات وتجربة توصيل احترافية</p>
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
        {/* Verified Customer Identity Portal (Gate + Profile) */}
        <section id="customer-auth-box" className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-xs">
          {customer && customer.isVerified ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <UserCheck size={24} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-base text-slate-900">أهلاً يا {customer.name}</span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                      <ShieldCheck size={12} /> عميل موثق
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 flex flex-wrap gap-3 mt-0.5">
                    <span className="font-mono font-bold"><Phone size={11} className="inline ml-1" />{customer.phone}</span>
                    {customer.email && <span className="font-mono"><Mail size={11} className="inline ml-1" />{customer.email}</span>}
                    {customer.orders?.length > 0 && (
                      <span className="text-sky-700 font-black">طلباتك السابقة: {customer.orders.length}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {customer.orders?.[0] && (
                  <button
                    type="button"
                    onClick={() => setTrackedOrder(customer.orders[0])}
                    className="px-3.5 py-2 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs font-black cursor-pointer"
                  >
                    تتبع آخر طلب ({customer.orders[0].orderNumber})
                  </button>
                )}
                <button
                  type="button"
                  onClick={logoutCustomer}
                  className="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <LogOut size={13} /> تسجيل الخروج
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-[11px] font-black">
                    <ShieldCheck size={13} /> بوابة عملاء الدليفري الموثقة
                  </span>
                  <h2 className="text-base sm:text-lg font-black text-slate-900 mt-1">
                    سجل حسابك وفعّله بـ OTP أو الإيميل قبل إرسال طلب الدليفري
                  </h2>
                </div>

                <div className="flex gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => { setAuthMode("REGISTER"); setAuthMsg(null); }}
                    className={`px-3.5 py-2 rounded-xl font-black cursor-pointer ${
                      authMode === "REGISTER" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    إنشاء حساب جديد
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAuthMode("LOGIN"); setAuthMsg(null); }}
                    className={`px-3.5 py-2 rounded-xl font-black cursor-pointer ${
                      authMode === "LOGIN" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    لدي حساب بالفعل
                  </button>
                </div>
              </div>

              {authMsg && (
                <div
                  className={`p-3 rounded-2xl text-xs font-bold border ${
                    authMsg.type === "ok"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-rose-50 border-rose-200 text-rose-700"
                  }`}
                >
                  {authMsg.text}
                </div>
              )}

              {authMode === "REGISTER" && (
                <form onSubmit={handleRegister} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <input
                    required
                    placeholder="الاسم ثلاثي *"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                  />
                  <input
                    required
                    dir="ltr"
                    placeholder="رقم الموبايل * (01xxxxxxxxx)"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-right font-bold"
                  />
                  <input
                    type="email"
                    required={verifyChannel === "EMAIL"}
                    dir="ltr"
                    placeholder="البريد الإلكتروني (لإرسال كود التفعيل)"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-right font-bold"
                  />
                  <input
                    type="password"
                    required
                    placeholder="كلمة مرور لحسابك *"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                  />
                  <input
                    placeholder="عنوان التوصيل الأساسي (اختياري)"
                    value={regAddress}
                    onChange={(e) => setRegAddress(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                  />

                  <div className="flex gap-1.5 items-center">
                    <select
                      value={verifyChannel}
                      onChange={(e) => setVerifyChannel(e.target.value as any)}
                      className="px-3 py-2.5 rounded-xl bg-slate-100 border border-slate-300 font-black flex-1"
                    >
                      <option value="EMAIL">📧 تفعيل عبر الإيميل</option>
                      <option value="PHONE_OTP">📱 تفعيل عبر الهاتف (OTP)</option>
                    </select>
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-black cursor-pointer disabled:opacity-50"
                    >
                      {authBusy ? "جاري الإرسال..." : "إرسال الكود"}
                    </button>
                  </div>
                </form>
              )}

              {authMode === "OTP" && (
                <form onSubmit={handleVerifyOtp} className="space-y-3 bg-orange-50/70 border border-orange-200 rounded-2xl p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-black text-slate-900 flex items-center gap-1.5">
                      <KeyRound size={15} className="text-orange-600" />
                      <span>أدخل رمز التفعيل المكون من 6 أرقام للحساب ({otpPhone})</span>
                    </div>
                    {fallbackOtpHint && (
                      <div className="px-3 py-1 rounded-xl bg-white border border-orange-300 font-mono font-black text-orange-700">
                        رمز التحقق الفوري: <span className="text-base">{fallbackOtpHint}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <input
                      required
                      dir="ltr"
                      maxLength={6}
                      placeholder="______"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="px-4 py-2.5 rounded-xl bg-white border-2 border-orange-300 font-mono text-center text-base font-black tracking-widest w-44"
                    />
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black cursor-pointer"
                    >
                      تأكيد وتفعيل الحساب ✅
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await fetch("/api/customers/auth", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "RESEND_OTP", phone: otpPhone }),
                        });
                        const d = await r.json();
                        if (d.fallbackOtp) setFallbackOtpHint(d.fallbackOtp);
                        setAuthMsg({ type: d.success ? "ok" : "err", text: d.message || d.error });
                      }}
                      className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 font-bold cursor-pointer"
                    >
                      إعادة إرسال الكود
                    </button>
                  </div>
                </form>
              )}

              {authMode === "LOGIN" && (
                <form onSubmit={handleLogin} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <input
                    required
                    dir="ltr"
                    placeholder="رقم الموبايل أو الإيميل *"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-right font-bold"
                  />
                  <input
                    type="password"
                    required
                    placeholder="كلمة المرور *"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                  />
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black cursor-pointer"
                  >
                    {authBusy ? "جاري التحقق..." : "تسجيل الدخول"}
                  </button>
                </form>
              )}
            </div>
          )}
        </section>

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
                        customerName: trackedOrder.customerName || customer?.name || "عميل دليفري",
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
                    <div className="h-44 bg-slate-100 relative">
                      <img src={item.imageUrl || "/images/menu/sz-tr08.jpg"} alt={item.nameAr} className="w-full h-full object-cover" />
                      <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-lg bg-slate-900/85 text-white text-xs font-black">
                        {item.price} ج.م
                      </span>
                    </div>
                    <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="text-sm font-black text-slate-900">{item.nameAr}</div>
                        {item.description && <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{item.description}</p>}
                      </div>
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

            {customer?.isVerified ? (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
                <div className="font-black text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 size={14} /> بيانات الحساب الموثق:
                </div>
                <div className="text-slate-800 font-bold">{customer.name} • {customer.phone}</div>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 font-bold flex items-center gap-2">
                <Lock size={15} className="shrink-0" />
                <span>الطلب متاح فقط بعد تسجيل وتفعيل حسابك بالأعلى لمنع الطلبات الوهمية.</span>
              </div>
            )}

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
              className={`w-full py-3.5 rounded-2xl text-white font-black text-sm cursor-pointer disabled:opacity-40 ${
                customer?.isVerified ? "bg-sky-600 hover:bg-sky-700" : "bg-orange-600 hover:bg-orange-700"
              }`}
            >
              {!customer?.isVerified
                ? "سجل وفعّل حسابك بالأعلى أولاً 🔒"
                : submitting
                ? "جاري إرسال طلبك..."
                : "تأكيد طلب الدليفري والبدء بالتتبع ✅"}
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

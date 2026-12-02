"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  LayoutDashboard,
  Package,
  Users,
  Wallet,
  UtensilsCrossed,
  Settings,
  LogOut,
  Lock,
  Unlock,
  KeyRound,
  User,
  ArrowRight,
  Building2,
} from "lucide-react";
import PwaInstallButton from "@/components/PwaInstallButton";
import OrcaSignature from "@/components/OrcaSignature";
import InventoryRecipesPanel from "@/components/admin/InventoryRecipesPanel";
import HrPayrollFinancePanel from "@/components/admin/HrPayrollFinancePanel";
import CustomersCrmPanel from "@/components/admin/CustomersCrmPanel";
import { CATEGORY_LABEL_MAP } from "@/lib/categories";

type AdminTab = "DASHBOARD" | "CUSTOMERS" | "INVENTORY" | "HR" | "FINANCE" | "MENU_BRANCHES" | "STAFF";

export default function ShrimpAdminPage() {
  const [staffUser, setStaffUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("DASHBOARD");
  const [selectedBranchId, setSelectedBranchId] = useState<string>("ALL");

  // Login
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");

  // Core
  const [branches, setBranches] = useState<any[]>([]);
  const [finance, setFinance] = useState<any>(null);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [newStaff, setNewStaff] = useState({ name: "", username: "", password: "", pin: "", role: "CASHIER", branchId: "" });
  const [newBranch, setNewBranch] = useState({ code: "", nameAr: "", address: "", phone: "15911", deliveryFee: "35" });

  useEffect(() => {
    try {
      const saved = localStorage.getItem("sz_staff");
      if (saved) {
        const parsed = JSON.parse(saved);
        setStaffUser(parsed);
        if (parsed.branchId) setSelectedBranchId(parsed.branchId);
      }
    } catch {}
  }, []);

  const loadCore = async () => {
    if (!staffUser) return;
    const bFilter = staffUser.branchId || selectedBranchId;
    const [bRes, fRes, mRes, uRes] = await Promise.all([
      fetch("/api/branches"),
      fetch(`/api/finance?branchId=${bFilter}`),
      fetch("/api/menu"),
      fetch(`/api/auth/users?requester=${encodeURIComponent(staffUser.username)}&branchId=${bFilter}`),
    ]);
    const [bData, fData, mData, uData] = await Promise.all([bRes.json(), fRes.json(), mRes.json(), uRes.json()]);
    if (bData.success) {
      setBranches(bData.branches || []);
      if (!newStaff.branchId && bData.branches?.[0]) setNewStaff((p) => ({ ...p, branchId: bData.branches[0].id }));
    }
    if (fData.success) setFinance(fData);
    if (mData.success) setMenuItems(mData.items || []);
    if (uData.success) setStaffList(uData.users || []);
  };

  useEffect(() => {
    if (staffUser) loadCore();
  }, [staffUser, selectedBranchId]);

  if (!staffUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-6" dir="rtl">
        <div className="max-w-md w-full mx-auto my-auto space-y-5">
          <div className="flex justify-between items-center">
            <Link href="/" className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-black text-slate-700 inline-flex items-center gap-1.5 shadow-2xs transition">
              <ArrowRight size={15} />
              <span>العودة للموقع الرئيسي</span>
            </Link>
            <PwaInstallButton variant="compact" target="admin" />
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
                setStaffUser(d.user);
                if (d.user.branchId) setSelectedBranchId(d.user.branchId);
                localStorage.setItem("sz_staff", JSON.stringify(d.user));
                setU("");
                setP("");
                setPin("");
              } else setErr(d.error || "بيانات الدخول غير صحيحة");
            }}
            autoComplete="off"
            className="bg-white border border-slate-200 rounded-3xl p-7 shadow-xl space-y-4"
          >
            <div className="text-center space-y-1.5">
              <img src="/shrimp-logo.jpg" alt="Shrimp Zone" className="w-16 h-16 mx-auto rounded-2xl border border-slate-200" />
              <div className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-black">
                <ShieldCheck size={12} /> بوابة الإدارة المركزية والفروع
              </div>
              <h1 className="text-xl font-black text-slate-900">إدارة شرمب زون التنفيذية</h1>
              <p className="text-xs text-slate-500">المالك • المدير العام • مديرو الفروع • المحاسبين</p>
            </div>
            {err && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">{err}</div>}
            <div className="relative">
              <input required autoComplete="off" readOnly onFocus={(e) => e.currentTarget.removeAttribute("readOnly")} placeholder="اسم المستخدم" value={u} onChange={(e) => setU(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm font-bold" />
              <User size={15} className="absolute left-3 top-3 text-slate-400" />
            </div>
            <div className="relative">
              <input required type="password" autoComplete="new-password" readOnly onFocus={(e) => e.currentTarget.removeAttribute("readOnly")} placeholder="كلمة المرور" value={p} onChange={(e) => setP(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm" />
              <Lock size={15} className="absolute left-3 top-3 text-slate-400" />
            </div>
            <div className="relative">
              <input required type="password" inputMode="numeric" autoComplete="off" readOnly onFocus={(e) => e.currentTarget.removeAttribute("readOnly")} placeholder="رمز PIN (6 أرقام)" value={pin} onChange={(e) => setPin(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm font-mono tracking-widest" />
              <KeyRound size={15} className="absolute left-3 top-3 text-slate-400" />
            </div>
            <button type="submit" className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-orange-600 text-white font-black text-sm cursor-pointer transition">دخول المنظومة</button>

            <div className="flex flex-wrap justify-center gap-2 pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-500">
              <Link href="/pos" className="hover:text-orange-600">شاشة الكاشير</Link>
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

  const isMaestro = staffUser.username === "maestro" || staffUser.role === "OWNER";
  const isGlobal = isMaestro || staffUser.role === "GENERAL_MANAGER";
  const effectiveBranchId = isGlobal ? selectedBranchId : staffUser.branchId || selectedBranchId;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between" dir="rtl">
      <div>
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img src="/shrimp-logo.jpg" alt="" className="w-10 h-10 rounded-xl border border-slate-200" />
              <div>
                <div className="font-black text-sm text-slate-900">
                  Shrimp Zone ERP • {staffUser.name}
                </div>
                <div className="text-[11px] text-slate-500 font-bold">
                  {staffUser.role} • {staffUser.branchName}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isGlobal && (
                <select
                  value={selectedBranchId}
                  onChange={(e) => setSelectedBranchId(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-orange-50 border border-orange-200 text-orange-950 text-xs font-black"
                >
                  <option value="ALL">🏢 جميع الفروع مجتمعة</option>
                  {branches.map((b) => <option key={b.id} value={b.id}>📍 {b.nameAr}</option>)}
                </select>
              )}
              <Link href="/pos" className="px-3 py-2 rounded-xl bg-slate-100 text-xs font-bold">الكاشير</Link>
              <Link href="/kds" className="px-3 py-2 rounded-xl bg-slate-100 text-xs font-bold">المطبخ</Link>
              <button type="button" onClick={() => { localStorage.removeItem("sz_staff"); setStaffUser(null); }} className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-black flex items-center gap-1 cursor-pointer">
                <LogOut size={13} /> خروج
              </button>
            </div>
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-3 flex flex-wrap gap-1.5">
            {[
              { id: "DASHBOARD", label: "النظرة التنفيذية والفروع", icon: <LayoutDashboard size={14} /> },
              { id: "CUSTOMERS", label: "قاعدة العملاء (CRM)", icon: <Users size={14} /> },
              { id: "INVENTORY", label: "المخازن والريسبي والنواقص", icon: <Package size={14} /> },
              { id: "HR", label: "العمالة والحضور والرواتب", icon: <Users size={14} /> },
              { id: "FINANCE", label: "المالية والشيفتات", icon: <Wallet size={14} /> },
              { id: "MENU_BRANCHES", label: "المنيو الموحد والفروع", icon: <UtensilsCrossed size={14} /> },
              { id: "STAFF", label: "الحسابات والأمان", icon: <Settings size={14} /> },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as AdminTab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 border cursor-pointer transition ${
                  activeTab === t.id ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          {activeTab === "DASHBOARD" && finance && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-3xl p-5">
                  <div className="text-xs font-bold text-slate-500">إجمالي المبيعات</div>
                  <div className="text-2xl font-black text-emerald-700 mt-1">{finance.summary?.totalRevenue} ج.م</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-3xl p-5">
                  <div className="text-xs font-bold text-slate-500">المصروفات والرواتب</div>
                  <div className="text-2xl font-black text-rose-600 mt-1">{finance.summary?.totalExpenses} ج.م</div>
                </div>
                <div className="bg-white border border-orange-200 rounded-3xl p-5">
                  <div className="text-xs font-bold text-slate-500">صافي الربح التشغيلي</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">{finance.summary?.netProfit} ج.م</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-3xl p-5">
                  <div className="text-xs font-bold text-slate-500">إجمالي الأوردرات</div>
                  <div className="text-2xl font-black text-sky-700 mt-1">{finance.summary?.ordersCount}</div>
                </div>
              </div>

              {/* Per-Branch Financial Comparison */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
                <h3 className="text-sm font-black flex items-center gap-2">
                  <Building2 size={17} className="text-orange-600" />
                  <span>أداء الفروع المستقلة ({finance.branchBreakdown?.length || 0} فروع)</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {(finance.branchBreakdown || []).map((b: any) => (
                    <div key={b.branchId} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                      <div className="font-black text-sm text-slate-900">{b.branchName}</div>
                      <div className="flex justify-between"><span>المبيعات:</span><strong className="text-emerald-700">{b.revenue} ج.م</strong></div>
                      <div className="flex justify-between"><span>المصروفات:</span><strong className="text-rose-600">{b.expenses} ج.م</strong></div>
                      <div className="flex justify-between pt-1 border-t border-slate-200"><span>الصافي:</span><strong className="text-slate-900">{b.netProfit} ج.م</strong></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "CUSTOMERS" && <CustomersCrmPanel />}

          {activeTab === "INVENTORY" && (
            <InventoryRecipesPanel branchId={effectiveBranchId} branches={branches} staffUser={staffUser} />
          )}

          {(activeTab === "HR" || activeTab === "FINANCE") && (
            <HrPayrollFinancePanel mode={activeTab} branchId={effectiveBranchId} branches={branches} staffUser={staffUser} />
          )}

          {activeTab === "MENU_BRANCHES" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
                <h3 className="text-sm font-black">المنيو والأسعار الموحدة ({menuItems.length} صنف)</h3>
                <div className="space-y-2 max-h-[500px] overflow-y-auto text-xs">
                  {menuItems.map((m) => (
                    <div key={m.id} className="flex justify-between items-center p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      <div>
                        <span className="font-black text-slate-900">{m.nameAr}</span>
                        <span className="text-slate-500 mr-2">({CATEGORY_LABEL_MAP[m.category] || m.category})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-orange-700">{m.price} ج.م</span>
                        <button
                          type="button"
                          onClick={async () => {
                            const np = prompt(`تعديل السعر الموحد لصنف (${m.nameAr}) على كل الفروع:`, String(m.price));
                            if (!np) return;
                            await fetch("/api/menu", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: m.id, price: Number(np) }),
                            });
                            loadCore();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 font-bold cursor-pointer"
                        >
                          تعديل السعر
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const r = await fetch("/api/branches", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(newBranch),
                  });
                  const d = await r.json();
                  if (d.success) {
                    setNewBranch({ code: "", nameAr: "", address: "", phone: "15911", deliveryFee: "35" });
                    loadCore();
                    alert("✅ تم افتتاح الفرع وتجهيز 10 ترابيزات ومخزن خاص له تلقائياً!");
                  }
                }}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 space-y-3 text-xs h-fit"
              >
                <h3 className="text-sm font-black">إضافة فرع جديد للمنظومة</h3>
                <input required placeholder="كود الفرع (مثل MAADI)" value={newBranch.code} onChange={(e) => setNewBranch({ ...newBranch, code: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-mono" />
                <input required placeholder="اسم الفرع بالعربي" value={newBranch.nameAr} onChange={(e) => setNewBranch({ ...newBranch, nameAr: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold" />
                <input required placeholder="العنوان التفصيلي" value={newBranch.address} onChange={(e) => setNewBranch({ ...newBranch, address: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300" />
                <div className="grid grid-cols-2 gap-2">
                  <input placeholder="الهاتف" value={newBranch.phone} onChange={(e) => setNewBranch({ ...newBranch, phone: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300" />
                  <input type="number" placeholder="رسوم الدليفري" value={newBranch.deliveryFee} onChange={(e) => setNewBranch({ ...newBranch, deliveryFee: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold" />
                </div>
                <button type="submit" className="w-full py-3 rounded-xl bg-orange-600 text-white font-black cursor-pointer">فتح فرع جديد</button>
              </form>
            </div>
          )}

          {activeTab === "STAFF" && (
            <div className="space-y-6">
              {isMaestro && (
                <div className="bg-slate-900 text-white rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-black text-orange-400">👑 سيادة المايسترو المالك (حساب محصن ومخفي)</div>
                    <div className="text-sm font-bold mt-1">التحكم الفوري في تعطيل وتفعيل حسابات كل الفروع</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/auth/users", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "TOGGLE_ALL_ACCOUNTS", enableAll: false, requesterRole: staffUser.role, requesterUsername: staffUser.username }),
                        });
                        loadCore();
                      }}
                      className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                    >
                      <Lock size={13} /> تعطيل كل الحسابات
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/auth/users", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "TOGGLE_ALL_ACCOUNTS", enableAll: true, requesterRole: staffUser.role, requesterUsername: staffUser.username }),
                        });
                        loadCore();
                      }}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                    >
                      <Unlock size={13} /> تفعيل كل الحسابات
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const r = await fetch("/api/auth/users", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        ...newStaff,
                        branchId: newStaff.role === "GENERAL_MANAGER" ? null : newStaff.branchId || activeBranchIdIfSingle(effectiveBranchId, branches),
                      }),
                    });
                    const d = await r.json();
                    if (d.success) {
                      setNewStaff({ name: "", username: "", password: "", pin: "", role: "CASHIER", branchId: "" });
                      loadCore();
                    } else alert(d.error);
                  }}
                  className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-5 space-y-2.5 text-xs h-fit"
                >
                  <h3 className="text-sm font-black">إضافة حساب موظف (كلمة واحدة)</h3>
                  <input required placeholder="الاسم" value={newStaff.name} onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold" />
                  <input required placeholder="اسم المستخدم" value={newStaff.username} onChange={(e) => setNewStaff({ ...newStaff, username: e.target.value.replace(/\s+/g, "").toLowerCase() })} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-mono" />
                  <div className="grid grid-cols-2 gap-2">
                    <input required type="password" placeholder="كلمة المرور" value={newStaff.password} onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300" />
                    <input required placeholder="PIN 6 أرقام" value={newStaff.pin} onChange={(e) => setNewStaff({ ...newStaff, pin: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-mono" />
                  </div>
                  <select value={newStaff.role} onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold">
                    <option value="GENERAL_MANAGER">المدير العام (كل الفروع)</option>
                    <option value="BRANCH_MANAGER">مدير فرع</option>
                    <option value="ACCOUNTANT">محاسب فرع</option>
                    <option value="CASHIER">كاشير فرع</option>
                    <option value="WAITER">ويتر صالة</option>
                    <option value="KDS">شيف / مطبخ KDS</option>
                  </select>
                  {newStaff.role !== "GENERAL_MANAGER" && (
                    <select value={newStaff.branchId} onChange={(e) => setNewStaff({ ...newStaff, branchId: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold">
                      {branches.map((b) => <option key={b.id} value={b.id}>{b.nameAr}</option>)}
                    </select>
                  )}
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-black cursor-pointer">إنشاء الحساب</button>
                </form>

                <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-5 space-y-2.5">
                  <h3 className="text-sm font-black">فريق الإدارة والفروع ({staffList.length})</h3>
                  <div className="space-y-2 max-h-[500px] overflow-y-auto text-xs">
                    {staffList.map((u) => (
                      <div key={u.id} className="flex flex-wrap justify-between items-center p-3 rounded-2xl bg-slate-50 border border-slate-200">
                        <div>
                          <div className="font-black text-slate-900">{u.name} <span className="font-mono text-orange-700">@{u.username}</span></div>
                          <div className="text-[11px] text-slate-500">
                            {u.role} • {u.branch?.nameAr || "جميع الفروع"} {isMaestro && `• PIN: ${u.pin}`}
                          </div>
                        </div>
                        {isMaestro && u.username !== "maestro" && (
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch("/api/auth/users", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ id: u.id, isActive: !u.isActive, requesterRole: staffUser.role, requesterUsername: staffUser.username }),
                              });
                              loadCore();
                            }}
                            className={`px-3 py-1 rounded-xl font-black cursor-pointer ${
                              u.isActive ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            {u.isActive ? "نشط" : "معطل"}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <footer className="py-5 border-t border-slate-200 bg-white mt-8">
        <OrcaSignature compact />
      </footer>
    </div>
  );
}

function activeBranchIdIfSingle(eff: string, branches: any[]) {
  return eff === "ALL" ? branches[0]?.id || null : eff;
}

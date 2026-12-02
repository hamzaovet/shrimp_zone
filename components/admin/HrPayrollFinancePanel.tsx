"use client";

import React, { useEffect, useState } from "react";
import { Users, UserPlus, CheckCircle2, Wallet, DollarSign, Clock } from "lucide-react";

interface HrFinanceProps {
  mode: "HR" | "FINANCE";
  branchId: string;
  branches: any[];
  staffUser: any;
}

export default function HrPayrollFinancePanel({ mode, branchId, branches, staffUser }: HrFinanceProps) {
  const activeBranchId = branchId === "ALL" ? branches[0]?.id || "" : branchId;

  // HR State
  const [employees, setEmployees] = useState<any[]>([]);
  const [empForm, setEmpForm] = useState({ name: "", phone: "", jobTitle: "شيف سي فود", baseSalary: "6500", shiftType: "مسائي" });
  const [adjForm, setAdjForm] = useState({ employeeId: "", type: "BONUS", amount: "", reason: "" });

  // Finance State
  const [finData, setFinData] = useState<any>(null);
  const [expForm, setExpForm] = useState({ title: "", category: "SUPPLIES", amount: "", notes: "" });

  const loadHr = async () => {
    const r = await fetch(`/api/hr?branchId=${branchId}`);
    const d = await r.json();
    if (d.success) {
      setEmployees(d.employees || []);
      if (!adjForm.employeeId && d.employees?.[0]) setAdjForm((p) => ({ ...p, employeeId: d.employees[0].id }));
    }
  };

  const loadFinance = async () => {
    const r = await fetch(`/api/finance?branchId=${branchId}`);
    const d = await r.json();
    if (d.success) setFinData(d);
  };

  useEffect(() => {
    if (mode === "HR") loadHr();
    if (mode === "FINANCE") loadFinance();
  }, [mode, branchId]);

  if (mode === "HR") {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!activeBranchId) return;
                const r = await fetch("/api/hr", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "ADD_EMPLOYEE", branchId: activeBranchId, ...empForm }),
                });
                const d = await r.json();
                if (d.success) {
                  setEmpForm({ name: "", phone: "", jobTitle: "شيف سي فود", baseSalary: "6500", shiftType: "مسائي" });
                  loadHr();
                }
              }}
              className="bg-white border border-slate-200 rounded-3xl p-5 space-y-2.5 text-xs"
            >
              <h3 className="text-sm font-black flex items-center gap-2"><UserPlus size={16} className="text-orange-600" /> تعيين موظف بالفرع</h3>
              <input required placeholder="الاسم الكامل" value={empForm.name} onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold" />
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="المسمى الوظيفي" value={empForm.jobTitle} onChange={(e) => setEmpForm({ ...empForm, jobTitle: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold" />
                <input required type="number" placeholder="الراتب الأساسي" value={empForm.baseSalary} onChange={(e) => setEmpForm({ ...empForm, baseSalary: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold" />
              </div>
              <input placeholder="الموبايل" value={empForm.phone} onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300" />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-black cursor-pointer">حفظ الموظف</button>
            </form>

            {/* Incentives, Deductions & Advances */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const emp = employees.find((x) => x.id === adjForm.employeeId);
                if (!emp) return;
                const r = await fetch("/api/hr", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "ADD_ADJUSTMENT",
                    ...adjForm,
                    branchId: emp.branchId,
                    recordedBy: staffUser.name,
                  }),
                });
                const d = await r.json();
                if (d.success) {
                  setAdjForm({ ...adjForm, amount: "", reason: "" });
                  loadHr();
                  alert("✅ تم تسجيل الحافز/الخصم وتحديث صافي الراتب");
                }
              }}
              className="bg-white border border-slate-200 rounded-3xl p-5 space-y-2.5 text-xs"
            >
              <h3 className="text-sm font-black flex items-center gap-2"><DollarSign size={16} className="text-sky-600" /> حوافز وخصومات وسلف</h3>
              <select value={adjForm.employeeId} onChange={(e) => setAdjForm({ ...adjForm, employeeId: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold">
                {employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.branch?.nameAr})</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select value={adjForm.type} onChange={(e) => setAdjForm({ ...adjForm, type: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold">
                  <option value="BONUS">حافز / مكافأة (+)</option>
                  <option value="DEDUCTION">خصم / جزاء (-)</option>
                  <option value="ADVANCE">سلفة نقدية (-)</option>
                </select>
                <input required type="number" placeholder="المبلغ (ج.م)" value={adjForm.amount} onChange={(e) => setAdjForm({ ...adjForm, amount: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold" />
              </div>
              <input required placeholder="السبب..." value={adjForm.reason} onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300" />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-600 text-white font-black cursor-pointer">تسجيل في كشف الشهر</button>
            </form>
          </div>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-black flex items-center gap-2">
              <Users size={17} className="text-orange-600" />
              <span>الحضور والانصراف وكشوف رواتب الشهر ({employees.length} موظف)</span>
            </h3>
            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {employees.map((emp) => {
                const mp = emp.monthPayroll;
                const att = emp.todayAttendance;
                return (
                  <div key={emp.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-[10px] bg-slate-900 text-white px-2 py-0.5 rounded ml-1.5">{emp.empCode}</span>
                        <span className="font-black text-sm text-slate-900">{emp.name}</span>
                        <span className="text-slate-500 mr-2">({emp.jobTitle} • {emp.branch?.nameAr})</span>
                      </div>
                      <div className="flex gap-1.5">
                        {["PRESENT", "LATE", "ABSENT"].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={async () => {
                              await fetch("/api/hr", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ action: "LOG_ATTENDANCE", employeeId: emp.id, branchId: emp.branchId, status: st }),
                              });
                              loadHr();
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                              att?.status === st
                                ? st === "PRESENT" ? "bg-emerald-600 text-white" : st === "LATE" ? "bg-amber-500 text-white" : "bg-rose-600 text-white"
                                : "bg-white border border-slate-300 text-slate-700"
                            }`}
                          >
                            {st === "PRESENT" ? "حاضر ✅" : st === "LATE" ? "متأخر" : "غياب"}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-xl border border-slate-200">
                      <div className="flex flex-wrap gap-3 font-bold">
                        <span>أساسي: {mp.baseSalary}</span>
                        <span className="text-emerald-700">حوافز: +{mp.totalBonuses}</span>
                        <span className="text-rose-600">خصم/سلف: -{mp.totalDeductions + mp.totalAdvances}</span>
                        <span className="text-slate-900 font-black">الصافي: {mp.netPayable} ج.م</span>
                      </div>
                      {mp.status === "PAID" ? (
                        <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-black">تم الصرف ✅</span>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch("/api/hr", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ action: "PAY_SALARY", employeeId: emp.id, paidBy: staffUser.name }),
                            });
                            loadHr();
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-orange-600 text-white font-black cursor-pointer"
                        >
                          اعتماد وصرف الراتب
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // FINANCE MODE
  return (
    <div className="space-y-6">
      {finData?.summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-5">
            <div className="text-xs font-bold text-slate-500">إجمالي المبيعات</div>
            <div className="text-2xl font-black text-emerald-700 mt-1">{finData.summary.totalRevenue} ج.م</div>
            <div className="text-[10px] text-slate-500 mt-1">صالة {finData.summary.dineInRevenue} • دليفري {finData.summary.deliveryRevenue} • تيك {finData.summary.takeawayRevenue}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-3xl p-5">
            <div className="text-xs font-bold text-slate-500">إجمالي المصروفات والرواتب</div>
            <div className="text-2xl font-black text-rose-600 mt-1">{finData.summary.totalExpenses} ج.م</div>
          </div>
          <div className="bg-white border border-orange-200 rounded-3xl p-5">
            <div className="text-xs font-bold text-slate-500">صافي الربح</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{finData.summary.netProfit} ج.م</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-3xl p-5">
            <div className="text-xs font-bold text-slate-500">عدد الأوردرات</div>
            <div className="text-2xl font-black text-sky-700 mt-1">{finData.summary.ordersCount}</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!activeBranchId) return;
            const r = await fetch("/api/finance", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "ADD_EXPENSE", branchId: activeBranchId, ...expForm, recordedBy: staffUser.name }),
            });
            const d = await r.json();
            if (d.success) {
              setExpForm({ title: "", category: "SUPPLIES", amount: "", notes: "" });
              loadFinance();
            }
          }}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-5 space-y-3 text-xs h-fit"
        >
          <h3 className="text-sm font-black flex items-center gap-2"><Wallet size={16} className="text-orange-600" /> تسجيل مصروفات فرع</h3>
          <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold">
            <option value="SUPPLIES">خامات ومستلزمات مطبخ</option>
            <option value="UTILITIES">كهرباء ومياه وغاز</option>
            <option value="MAINTENANCE">صيانة معدات</option>
            <option value="OTHER">نثريات أخرى</option>
          </select>
          <input required placeholder="بيان المصروف" value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold" />
          <input required type="number" placeholder="المبلغ (ج.م)" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold" />
          <button type="submit" className="w-full py-3 rounded-xl bg-slate-900 text-white font-black cursor-pointer">ترحيل للمحاسبة</button>
        </form>

        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-black flex items-center gap-2"><Clock size={16} className="text-sky-600" /> شيفتات الكاشيرات المتعددة بالفروع</h3>
            <div className="space-y-2 max-h-48 overflow-y-auto text-xs">
              {(finData?.shifts || []).map((sh: any) => (
                <div key={sh.id} className="flex justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <div>
                    <span className="font-black">{sh.cashierName}</span>
                    <span className="text-slate-500 mr-2">({sh.branch?.nameAr})</span>
                  </div>
                  <div className="font-black">
                    {sh.status === "OPEN" ? <span className="text-emerald-700">وردية مفتوحة</span> : <span>مقفلة • {sh.expectedCash} ج.م</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-2.5">
            <h3 className="text-sm font-black">سجل المصروفات والرواتب</h3>
            <div className="space-y-2 max-h-56 overflow-y-auto text-xs">
              {(finData?.expenses || []).map((ex: any) => (
                <div key={ex.id} className="flex justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <span className="font-black text-slate-900">{ex.title}</span>
                    <span className="text-slate-500 mr-2">({ex.branch?.nameAr})</span>
                  </div>
                  <span className="font-black text-rose-600">-{ex.amount} ج.م</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

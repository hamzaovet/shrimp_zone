"use client";

import React, { useEffect, useState } from "react";
import { Users, CheckCircle2, Clock, Search, MapPin, Phone, Mail, ShoppingBag, ShieldCheck } from "lucide-react";

export default function CustomersCrmPanel() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({ total: 0, verifiedCount: 0, unverifiedCount: 0, totalDeliveryRevenue: 0 });
  const [q, setQ] = useState("");
  const [filterVerified, setFilterVerified] = useState<"ALL" | "VERIFIED" | "UNVERIFIED">("ALL");
  const [loading, setLoading] = useState(true);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ q, verified: filterVerified });
      const res = await fetch(`/api/customers?${qs.toString()}`);
      const d = await res.json();
      if (d.success) {
        setCustomers(d.customers || []);
        setSummary(d.summary || {});
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [filterVerified]);

  const toggleVerify = async (cust: any) => {
    await fetch("/api/customers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: cust.id, isVerified: !cust.isVerified }),
    });
    loadCustomers();
  };

  return (
    <div className="space-y-6">
      {/* CRM Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-3xl p-5">
          <div className="text-xs font-bold text-slate-500">إجمالي عملاء الدليفري (CRM)</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{summary.total || 0}</div>
        </div>
        <div className="bg-white border border-emerald-200 rounded-3xl p-5">
          <div className="text-xs font-bold text-slate-500">حسابات موثقة (OTP / Email)</div>
          <div className="text-2xl font-black text-emerald-700 mt-1">{summary.verifiedCount || 0}</div>
        </div>
        <div className="bg-white border border-amber-200 rounded-3xl p-5">
          <div className="text-xs font-bold text-slate-500">بانتظار التفعيل</div>
          <div className="text-2xl font-black text-amber-600 mt-1">{summary.unverifiedCount || 0}</div>
        </div>
        <div className="bg-white border border-sky-200 rounded-3xl p-5">
          <div className="text-xs font-bold text-slate-500">مبيعات العملاء المسجلين</div>
          <div className="text-2xl font-black text-sky-700 mt-1">{summary.totalDeliveryRevenue || 0} ج.م</div>
        </div>
      </div>

      {/* Filters & List */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-orange-600" />
            <h3 className="text-sm font-black text-slate-900">قاعدة بيانات العملاء الموثقين وطلبات الدليفري</h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadCustomers();
              }}
              className="flex gap-1"
            >
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="بحث بالاسم، الموبايل، الإيميل، العنوان..."
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 w-60 font-bold"
              />
              <button type="submit" className="px-3 py-2 rounded-xl bg-slate-900 text-white font-black cursor-pointer">
                <Search size={14} />
              </button>
            </form>

            {[
              { k: "ALL", l: "الكل" },
              { k: "VERIFIED", l: "موثقين ✅" },
              { k: "UNVERIFIED", l: "قيد التفعيل ⏳" },
            ].map((f) => (
              <button
                key={f.k}
                type="button"
                onClick={() => setFilterVerified(f.k as any)}
                className={`px-3 py-2 rounded-xl font-black border cursor-pointer ${
                  filterVerified === f.k ? "bg-orange-600 text-white border-orange-600" : "bg-slate-50 text-slate-700 border-slate-200"
                }`}
              >
                {f.l}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-8 text-center text-xs font-bold text-slate-500">جاري تحميل قاعدة العملاء...</div>
        ) : customers.length === 0 ? (
          <div className="py-10 text-center text-xs font-bold text-slate-500">لا يوجد عملاء مسجلون مطابقون للبحث</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {customers.map((c) => (
              <div key={c.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-slate-900">{c.name}</span>
                      {c.isVerified ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                          <CheckCircle2 size={11} /> موثق ({c.verifyChannel === "EMAIL" ? "إيميل" : "OTP"})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">
                          <Clock size={11} /> بانتظار التفعيل
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-600 mt-1">
                      <span className="inline-flex items-center gap-1 font-mono font-bold"><Phone size={11} /> {c.phone}</span>
                      {c.email && <span className="inline-flex items-center gap-1 font-mono"><Mail size={11} /> {c.email}</span>}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleVerify(c)}
                    className={`px-2.5 py-1.5 rounded-xl font-black cursor-pointer inline-flex items-center gap-1 ${
                      c.isVerified ? "bg-white border border-slate-300 text-slate-600" : "bg-emerald-600 text-white"
                    }`}
                  >
                    <ShieldCheck size={12} />
                    <span>{c.isVerified ? "إلغاء التوثيق" : "تفعيل يدوي"}</span>
                  </button>
                </div>

                {c.defaultAddress && (
                  <div className="flex items-start gap-1.5 text-[11px] text-slate-700 bg-white p-2 rounded-xl border border-slate-200">
                    <MapPin size={12} className="text-orange-600 shrink-0 mt-0.5" />
                    <span>{c.defaultAddress} • <strong>{c.defaultBranchName}</strong></span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 border-t border-slate-200 font-bold">
                  <span className="inline-flex items-center gap-1 text-slate-700">
                    <ShoppingBag size={12} className="text-sky-600" />
                    <span>الطلبات: <strong>{c.ordersCount}</strong></span>
                  </span>
                  <span className="text-orange-700 font-black">إجمالي الصرف: {c.totalSpent} ج.م</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

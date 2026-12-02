"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { Printer, ArrowRight, QrCode, Truck, UtensilsCrossed } from "lucide-react";
import OrcaSignature from "@/components/OrcaSignature";
import PwaInstallButton from "@/components/PwaInstallButton";

export default function ShrimpQrCardPage() {
  const [origin, setOrigin] = useState("https://shrimp-zone.vercel.app");
  const [siteQr, setSiteQr] = useState("");
  const [dineInQr, setDineInQr] = useState("");
  const [deliveryQr, setDeliveryQr] = useState("");

  useEffect(() => {
    const o = typeof window !== "undefined" ? window.location.origin : "https://shrimp-zone.vercel.app";
    setOrigin(o);

    Promise.all([
      QRCode.toDataURL(`${o}/?source=qr`, { width: 280, margin: 1, color: { dark: "#0f172a", light: "#ffffff" } }),
      QRCode.toDataURL(`${o}/order?source=table-qr`, { width: 280, margin: 1, color: { dark: "#ea580c", light: "#ffffff" } }),
      QRCode.toDataURL(`${o}/delivery?source=delivery-qr`, { width: 280, margin: 1, color: { dark: "#0284c7", light: "#ffffff" } }),
    ]).then(([s, t, d]) => {
      setSiteQr(s);
      setDineInQr(t);
      setDeliveryQr(d);
    });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6" dir="rtl">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3">
            <Link href="/" className="px-3 py-2 rounded-xl bg-slate-100 text-xs font-bold inline-flex items-center gap-1">
              <ArrowRight size={14} /> الرئيسية
            </Link>
            <h1 className="text-sm font-black text-slate-900">بوستر وكروت الـ QR الرسمية — الصالة والدليفري والموقع</h1>
          </div>
          <div className="flex items-center gap-2">
            <PwaInstallButton variant="compact" target="landing" />
            <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer">
              <Printer size={14} /> طباعة البوستر
            </button>
          </div>
        </div>

        <div className="bg-white border-2 border-slate-200 rounded-3xl p-8 shadow-xl space-y-8 print:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-center gap-4">
              <img src="/shrimp-logo.jpg" alt="Shrimp Zone" className="w-20 h-20 rounded-2xl border border-slate-200 object-contain" />
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900">مطعم شرمب زون — SHRIMP ZONE</h2>
                <p className="text-xs text-slate-500 font-bold">التجمع الخامس • شيراتون • مدينة نصر • مارينا 5</p>
              </div>
            </div>
            <div className="text-left text-xs font-black text-orange-600">
              <div>الخط الساخن: 15911</div>
              <div className="text-slate-500 font-mono" dir="ltr">{origin}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
            <div className="p-5 rounded-3xl bg-orange-50/70 border border-orange-200 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-600 text-white text-xs font-black">
                <UtensilsCrossed size={13} /> 1 • كود ترابيزة الصالة
              </div>
              <div className="bg-white p-3 rounded-2xl border border-orange-200 inline-block">
                {dineInQr && <img src={dineInQr} alt="Dine In QR" className="w-44 h-44" />}
              </div>
              <p className="text-xs font-bold text-slate-700">امسح وأدخل رقم الترابيزة لطلب المنيو وتزويد الأصناف وطلب الشيك</p>
            </div>

            <div className="p-5 rounded-3xl bg-sky-50/70 border border-sky-200 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-600 text-white text-xs font-black">
                <Truck size={13} /> 2 • كود طلب الدليفري
              </div>
              <div className="bg-white p-3 rounded-2xl border border-sky-200 inline-block">
                {deliveryQr && <img src={deliveryQr} alt="Delivery QR" className="w-44 h-44" />}
              </div>
              <p className="text-xs font-bold text-slate-700">امسح لاختيار أقرب فرع وتسجيل بياناتك وتتبع طلبك لحظياً</p>
            </div>

            <div className="p-5 rounded-3xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 text-white text-xs font-black">
                <QrCode size={13} /> 3 • الموقع وتثبيت التطبيق
              </div>
              <div className="bg-white p-3 rounded-2xl border border-slate-200 inline-block">
                {siteQr && <img src={siteQr} alt="Site QR" className="w-44 h-44" />}
              </div>
              <p className="text-xs font-bold text-slate-700">تصفح المنيو الموحد وتقييمات العملاء وتنزيل تطبيق الموبايل</p>
            </div>
          </div>

          <OrcaSignature />
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { Download, Monitor, Smartphone, CheckCircle, Sparkles, X, Share2 } from "lucide-react";

interface PwaInstallButtonProps {
  className?: string;
  variant?: "button" | "compact" | "banner";
  target?: "admin" | "pos" | "kds" | "waiter" | "order" | "delivery" | "card" | "landing";
  customLabel?: string;
}

export default function PwaInstallButton({
  className = "",
  variant = "button",
  target = "landing",
  customLabel,
}: PwaInstallButtonProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [isWindows, setIsWindows] = useState<boolean>(false);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [installSuccess, setInstallSuccess] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes("android-app://");
    if (isStandalone) setIsInstalled(true);

    setIsWindows(window.navigator.userAgent.toLowerCase().includes("win"));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setInstallSuccess(true);
      setDeferredPrompt(null);
      setTimeout(() => setInstallSuccess(false), 5000);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === "accepted") {
          setIsInstalled(true);
          setInstallSuccess(true);
        }
        setDeferredPrompt(null);
      } catch {
        setShowModal(true);
      }
    } else {
      setShowModal(true);
    }
  };

  if (isInstalled && !installSuccess) return null;

  const installerUrl = `/api/desktop-installer?target=${target}`;
  const defaultLabel = isWindows ? "تثبيت التطبيق للكمبيوتر" : "تثبيت تطبيق Shrimp Zone";

  return (
    <>
      {variant === "compact" ? (
        <button
          type="button"
          onClick={handleInstallClick}
          className={`py-2 px-3 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer shadow-xs ${className}`}
        >
          {isWindows ? <Monitor size={14} className="text-sky-600" /> : <Smartphone size={14} className="text-sky-600" />}
          <span>{customLabel || "تثبيت التطبيق"}</span>
        </button>
      ) : variant === "banner" ? (
        <div className={`p-4 rounded-2xl bg-white border border-orange-200 shadow-sm flex flex-wrap items-center justify-between gap-3 ${className}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
              <Smartphone size={20} />
            </div>
            <div className="text-right">
              <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                <span>تطبيق شرمب زون (PWA & Desktop)</span>
                <span className="px-2 py-0.5 rounded-full bg-orange-100 text-[10px] text-orange-800 font-bold">سريع</span>
              </div>
              <div className="text-[11px] text-slate-500">
                ثبّت التطبيق على موبايلك أو جهاز الكاشير والكمبيوتر بضغطة واحدة.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleInstallClick}
            className="py-2 px-4 rounded-xl bg-slate-900 hover:bg-orange-600 text-white font-black text-xs transition flex items-center gap-2 cursor-pointer"
          >
            <Download size={14} />
            <span>{customLabel || "تثبيت التطبيق الآن"}</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleInstallClick}
          className={`py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-orange-600 text-white font-black text-xs transition flex items-center gap-2 cursor-pointer ${className}`}
        >
          {isWindows ? <Monitor size={15} /> : <Smartphone size={15} />}
          <span>{customLabel || defaultLabel}</span>
        </button>
      )}

      {installSuccess && (
        <div className="fixed bottom-5 left-5 z-50 p-4 rounded-2xl bg-white border border-orange-300 text-slate-900 flex items-center gap-3 shadow-xl" dir="rtl">
          <CheckCircle className="text-orange-600" size={20} />
          <div className="text-xs font-black">تم تثبيت تطبيق Shrimp Zone بنجاح!</div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 shadow-2xl text-slate-900 space-y-4 text-right">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-orange-50 text-orange-600 border border-orange-100">
                  <Sparkles size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">تثبيت تطبيق Shrimp Zone • شرمب زون</h3>
                  <p className="text-[11px] text-slate-500">على الكمبيوتر والآيفون والأندرويد</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowModal(false)} className="p-1.5 rounded-xl bg-slate-100 cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700">
              {isWindows && (
                <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200 space-y-2">
                  <div className="font-black text-orange-950 text-xs flex items-center gap-2">
                    <Monitor size={16} className="text-orange-600" />
                    <span>تثبيت أيقونة الكمبيوتر (Windows Desktop):</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    اضغط لتحميل أداة التثبيت وفتح شاشة ({target}) كبرنامج مستقل على سطح المكتب!
                  </p>
                  <a
                    href={installerUrl}
                    download={`Install-ShrimpZone-${target}.bat`}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-orange-600 text-white font-black text-xs flex items-center justify-center gap-2 transition"
                  >
                    <Download size={14} />
                    <span>تحميل أداة التثبيت للديسكتوب (.bat)</span>
                  </a>
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Smartphone size={15} className="text-orange-600" />
                  <span>للأندرويد (Android Chrome):</span>
                </div>
                <p className="text-[11px] text-slate-600">اضغط (⋮) أعلى المتصفح واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Share2 size={15} className="text-sky-600" />
                  <span>للآيفون (iPhone Safari):</span>
                </div>
                <p className="text-[11px] text-slate-600">اضغط زر المشاركة (Share) أسفل الشاشة واختر «إضافة إلى الصفحة الرئيسية».</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </>
  );
}

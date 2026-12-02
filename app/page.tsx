"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Phone,
  Clock,
  QrCode,
  Truck,
  UtensilsCrossed,
  Star,
  ChefHat,
  Monitor,
  Shield,
  ArrowLeft,
  Tablet,
  ExternalLink,
  Send,
} from "lucide-react";
import PwaInstallButton from "@/components/PwaInstallButton";
import OrcaSignature from "@/components/OrcaSignature";

const CATEGORY_LABELS: Record<string, string> = {
  ALL: "كل الأصناف",
  BUCKETS: "🪣 جرادل السي فود",
  TRAYS: "🦞 الصواني العائلية",
  TAGINES: "🍲 الطواجن",
  SANDWICHES: "🥖 الساندوتشات",
  PASTA_RICE: "🍝 باستا وأرز",
  SOUPS_SALADS: "🥣 ملوخية وشوربة",
  DRINKS: "🥤 المشروبات",
};

export default function ShrimpZoneLandingPage() {
  const [branches, setBranches] = useState<any[]>([]);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [avgRating, setAvgRating] = useState(4.9);
  const [activeCat, setActiveCat] = useState("ALL");

  // Review Form
  const [revBranchId, setRevBranchId] = useState("");
  const [revName, setRevName] = useState("");
  const [revType, setRevType] = useState("DINE_IN");
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState("");
  const [revMsg, setRevMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/branches")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setBranches(d.branches || []);
          if (d.branches?.[0]) setRevBranchId(d.branches[0].id);
        }
      })
      .catch(() => {});

    fetch("/api/menu")
      .then((r) => r.json())
      .then((d) => d.success && setMenuItems(d.items || []))
      .catch(() => {});

    fetch("/api/reviews")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setReviews(d.reviews || []);
          setAvgRating(d.avgRating || 4.9);
        }
      })
      .catch(() => {});
  }, []);

  const filteredMenu = menuItems.filter((m) => (activeCat === "ALL" ? true : m.category === activeCat));

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevMsg(null);
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        branchId: revBranchId,
        customerName: revName,
        orderType: revType,
        rating: revRating,
        foodRating: revRating,
        serviceRating: revRating,
        comment: revComment,
      }),
    });
    const d = await res.json();
    if (d.success) {
      setRevMsg(d.message);
      setRevName("");
      setRevComment("");
      setReviews((p) => [d.review, ...p]);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900" dir="rtl">
      {/* Top Architectural Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-lg border-b border-slate-200/80 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/shrimp-logo.jpg"
              alt="Shrimp Zone"
              className="w-11 h-11 rounded-2xl border border-slate-200 object-contain bg-white p-0.5 shadow-xs"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-base sm:text-lg text-slate-900">SHRIMP ZONE</span>
                <span className="px-2 py-0.5 rounded-full bg-orange-600 text-white text-[10px] font-black">
                  شرمب زون
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-bold">مملكة السي فود • التجمع • شيراتون • مدينة نصر • مارينا</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <Link
              href="/order"
              className="px-3 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black flex items-center gap-1.5 shadow-xs transition"
            >
              <QrCode size={14} />
              <span>طلب صالة</span>
            </Link>
            <Link
              href="/delivery"
              className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black flex items-center gap-1.5 shadow-xs transition"
            >
              <Truck size={14} />
              <span>دليفري</span>
            </Link>
            <Link
              href="/waiter"
              className="hidden sm:inline-flex px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold items-center gap-1"
            >
              <Tablet size={13} />
              <span>الويتر</span>
            </Link>
            <Link
              href="/kds"
              className="hidden sm:inline-flex px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold items-center gap-1"
            >
              <ChefHat size={13} />
              <span>المطبخ</span>
            </Link>
            <Link
              href="/pos"
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold inline-flex items-center gap-1"
            >
              <Monitor size={13} />
              <span>الكاشير</span>
            </Link>
            <Link
              href="/admin"
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black inline-flex items-center gap-1.5"
            >
              <Shield size={13} />
              <span>الإدارة</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Visual Seafood Hero Bento */}
      <section className="bg-white border-b border-slate-200 py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-50 border border-orange-200 text-orange-800 text-xs font-black">
              <span>🦐 طازج يومياً • منيو موحد في 4 فروع</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 leading-[1.18]">
              أصل السي فود في مصر —{" "}
              <span className="sz-gradient-text">شرمب زون</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 font-semibold leading-relaxed">
              اطلب من ترابيزتك بالـ QR داخل الصالة أو عبر الدليفري بالتتبع اللحظي، بنفس المنيو والأسعار الموحدة في فروع التجمع وشيراتون ومدينة نصر ومارينا.
            </p>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link
                href="/order"
                className="px-5 py-3.5 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-black text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-orange-600/20 transition"
              >
                <QrCode size={16} />
                <span>طلب ترابيزة الصالة (QR)</span>
              </Link>
              <Link
                href="/delivery"
                className="px-5 py-3.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-black text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-sky-600/20 transition"
              >
                <Truck size={16} />
                <span>اطلب دليفري وتتبعه</span>
              </Link>
              <a
                href="tel:15911"
                className="px-4 py-3.5 rounded-2xl bg-slate-900 text-white font-black text-xs flex items-center gap-1.5"
              >
                <Phone size={14} className="text-orange-400" />
                <span>الخط الساخن: 15911</span>
              </a>
            </div>

            <div className="pt-2">
              <PwaInstallButton variant="banner" target="landing" />
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-12 gap-3 sm:gap-4">
            <div className="col-span-12 sm:col-span-7 relative rounded-3xl overflow-hidden border border-slate-200 shadow-lg h-64 sm:h-[380px] group">
              <img
                src="/images/hero-shrimp.jpg"
                alt="Shrimp Zone Seafood Platter"
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
              <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-white/95 text-slate-900 text-[11px] font-black shadow-sm">
                🔥 جرادل وصواني شرمب زون
              </div>
              <div className="absolute bottom-4 right-4 left-4 text-white">
                <div className="text-base font-black">خلطات شرمب زون الخاصة بالصوصات</div>
                <div className="text-xs text-slate-200">دايناميت • تايجر • بترفلاي • كاجون</div>
              </div>
            </div>

            <div className="col-span-12 sm:col-span-5 grid grid-cols-2 sm:grid-cols-1 gap-3 sm:gap-4">
              <div className="relative rounded-3xl overflow-hidden border border-slate-200 shadow-md h-40 sm:h-[182px] group">
                <img
                  src="/images/hero-paella.jpg"
                  alt="Seafood Paella"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                <div className="absolute bottom-3 right-3 text-white">
                  <div className="text-xs font-black">طواجن وباستا سي فود</div>
                  <div className="text-[10px] text-slate-200">قنبلة • كافيار • صيادية</div>
                </div>
              </div>

              <div className="relative rounded-3xl overflow-hidden border border-slate-200 shadow-md h-40 sm:h-[182px] group">
                <img
                  src="/images/hero-calamari.jpg"
                  alt="Fried Calamari & Fish"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                <div className="absolute bottom-3 right-3 text-white">
                  <div className="text-xs font-black">تتبع لحظي وQR الترابيزة</div>
                  <div className="text-[10px] text-slate-200">صالة • تيك أواي • دليفري</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Branches Showcase */}
      <section className="py-10 max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-black text-slate-900">فروع شرمب زون الرسمية في مصر</h2>
            <p className="text-xs text-slate-500 font-bold">اختر فرعك لطلب الصالة أو الدليفري أو معاينة باركود الترابيزات</p>
          </div>
          <Link
            href="/card"
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-black inline-flex items-center gap-1.5"
          >
            <QrCode size={14} />
            <span>كروت QR الصالة والدليفري للطباعة</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {branches.map((b) => (
            <div key={b.id} className="sz-card sz-card-hover rounded-3xl p-5 space-y-3 border-t-4 border-t-sky-600">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200 text-[10px] font-black">
                  {b.code}
                </span>
                <span className="text-[11px] font-bold text-orange-700">توصيل: {b.deliveryFee} ج.م</span>
              </div>
              <h3 className="text-base font-black text-slate-900">{b.nameAr}</h3>
              <div className="text-xs text-slate-600 space-y-1">
                <div className="flex items-start gap-1.5">
                  <MapPin size={14} className="text-orange-600 shrink-0 mt-0.5" />
                  <span>{b.address}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock size={14} className="text-sky-600 shrink-0" />
                  <span>{b.hoursText}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <Link
                  href={`/order?branch=${b.code}`}
                  className="py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-800 text-[11px] font-black text-center"
                >
                  QR الصالة
                </Link>
                <Link
                  href={`/delivery?branch=${b.code}`}
                  className="py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 text-[11px] font-black text-center"
                >
                  طلب دليفري
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Unified Menu Section */}
      <section className="py-12 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-7">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-xs font-black mb-2">
                <UtensilsCrossed size={13} />
                المنيو والأسعار الموحدة لجميع الفروع
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900">اختيارات شرمب زون البحرية</h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {Object.entries(CATEGORY_LABELS).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setActiveCat(k)}
                  className={`px-3 py-2 rounded-xl text-xs font-black border cursor-pointer transition ${
                    activeCat === k
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredMenu.map((item) => (
              <div
                key={item.id}
                className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs hover:shadow-xl hover:border-orange-300 transition flex flex-col justify-between group"
              >
                <div className="h-44 bg-slate-100 relative overflow-hidden">
                  <img
                    src={item.imageUrl || "/images/menu/bucket.jpg"}
                    alt={item.nameAr}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  {item.isPopular && (
                    <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-orange-600 text-white text-[10px] font-black shadow-sm">
                      الأكثر طلباً 🔥
                    </span>
                  )}
                  <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-xl bg-slate-900/90 text-white text-xs font-black">
                    {item.price} ج.م
                  </span>
                </div>
                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-black text-slate-900">{item.nameAr}</h3>
                    {item.description && (
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{item.description}</p>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 pt-2">
                    <Link
                      href="/order"
                      className="py-2 rounded-xl bg-orange-50 hover:bg-orange-600 hover:text-white text-orange-800 text-[11px] font-black text-center transition"
                    >
                      اطلب صالة
                    </Link>
                    <Link
                      href="/delivery"
                      className="py-2 rounded-xl bg-sky-50 hover:bg-sky-600 hover:text-white text-sky-800 text-[11px] font-black text-center transition"
                    >
                      دليفري
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Customer Reviews (Dine-in & Delivery) */}
      <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-black text-slate-900">تقييمات وآراء عملائنا</h2>
              <p className="text-xs text-slate-500">آراء عملاء الصالة والدليفري في كل فروع شرمب زون</p>
            </div>
            <div className="px-4 py-2 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-1.5">
              <Star size={18} className="text-amber-500 fill-amber-500" />
              <span className="text-lg font-black text-slate-900">{avgRating}</span>
              <span className="text-xs text-slate-500">/ 5</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {reviews.slice(0, 6).map((rev) => (
              <div key={rev.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 shadow-2xs">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-black text-slate-900">{rev.customerName}</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                    {rev.orderType === "DELIVERY" ? "دليفري 🛵" : "صالة 🍽️"} • {rev.branch?.nameAr}
                  </span>
                </div>
                <div className="flex gap-0.5">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} size={13} className="text-amber-500 fill-amber-500" />
                  ))}
                </div>
                {rev.comment && <p className="text-xs text-slate-600">{rev.comment}</p>}
              </div>
            ))}
          </div>
        </div>

        <form
          onSubmit={submitReview}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-3.5 text-xs"
        >
          <h3 className="text-base font-black text-slate-900">شاركنا تقييمك عن زيارتك أو الدليفري</h3>
          {revMsg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">{revMsg}</div>}
          <input
            required
            placeholder="اسمك الكريم"
            value={revName}
            onChange={(e) => setRevName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={revBranchId}
              onChange={(e) => setRevBranchId(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.nameAr}</option>
              ))}
            </select>
            <select
              value={revType}
              onChange={(e) => setRevType(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
            >
              <option value="DINE_IN">تجربة الصالة</option>
              <option value="DELIVERY">تجربة الدليفري</option>
            </select>
          </div>
          <select
            value={revRating}
            onChange={(e) => setRevRating(Number(e.target.value))}
            className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
          >
            <option value={5}>⭐⭐⭐⭐⭐ ممتاز (5/5)</option>
            <option value={4}>⭐⭐⭐⭐ جيد جداً (4/5)</option>
            <option value={3}>⭐⭐⭐ جيد (3/5)</option>
          </select>
          <textarea
            rows={3}
            placeholder="اكتب رأيك في الأكل والخدمة..."
            value={revComment}
            onChange={(e) => setRevComment(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
          />
          <button type="submit" className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-black flex items-center justify-center gap-1.5 cursor-pointer">
            <Send size={14} />
            <span>إرسال التقييم</span>
          </button>
        </form>
      </section>

      {/* Footer + Facebook + Orca */}
      <footer className="bg-slate-100 border-t border-slate-200 py-8 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
            <div className="flex items-center gap-3">
              <img src="/shrimp-logo.jpg" alt="Shrimp Zone" className="w-10 h-10 rounded-xl border border-slate-300 bg-white" />
              <div>
                <div className="font-black text-slate-900">Shrimp Zone • شرمب زون</div>
                <div className="text-[11px]">الخط الساخن: 15911 • دليفري: 01008026075</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 font-bold">
              <a href="https://www.facebook.com/shrimpzone1/" target="_blank" rel="noopener noreferrer" className="text-blue-700 inline-flex items-center gap-1">
                <ExternalLink size={13} /> صفحة الفيسبوك الرسمية
              </a>
              <Link href="/order" className="hover:text-orange-600">طلب الصالة (QR)</Link>
              <Link href="/delivery" className="hover:text-sky-600">الدليفري</Link>
              <Link href="/pos" className="hover:text-slate-900">الكاشير</Link>
              <Link href="/kds" className="hover:text-slate-900">المطبخ KDS</Link>
              <Link href="/admin" className="hover:text-slate-900">الإدارة</Link>
            </div>
          </div>
          <OrcaSignature />
        </div>
      </footer>
    </div>
  );
}

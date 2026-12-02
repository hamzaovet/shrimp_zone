import crypto from "crypto";
import { prisma } from "../lib/prisma";

async function main() {
  console.log("Seeding Shrimp Zone Multi-Branch Database with Official Menu...");

  // 1. Brand Settings
  await prisma.brandSettings.upsert({
    where: { id: "default" },
    update: {
      brandNameAr: "شرمب زون",
      brandNameEn: "Shrimp Zone",
      hotline: "15911",
      phone: "01008026075",
      facebookUrl: "https://www.facebook.com/shrimpzone1/",
    },
    create: {
      id: "default",
      brandNameAr: "شرمب زون",
      brandNameEn: "Shrimp Zone",
      hotline: "15911",
      phone: "01008026075",
      facebookUrl: "https://www.facebook.com/shrimpzone1/",
    },
  });

  // 2. Official Shrimp Zone Branches
  const branchesData = [
    {
      code: "TAGAMO5",
      nameAr: "فرع التجمع الخامس",
      nameEn: "Fifth Settlement",
      address: "محور محمد نجيب، ميدان أحمد عرابي، القاهرة الجديدة",
      hoursText: "يومياً من 2:00 مساءً إلى 2:00 صباحاً",
      phone: "15911",
      deliveryFee: 45,
    },
    {
      code: "SHERATON",
      nameAr: "فرع شيراتون",
      nameEn: "Sheraton",
      address: "شارع المشير أحمد إسماعيل، مساكن شيراتون، النزهة (بجوار عمارات صقر قريش ومول سكاي لاين)",
      hoursText: "يومياً من 12:00 ظهراً إلى 2:00 صباحاً",
      phone: "15911",
      deliveryFee: 40,
    },
    {
      code: "NASR_CITY",
      nameAr: "فرع مدينة نصر",
      nameEn: "Nasr City",
      address: "19 شارع عباس العقاد، أمام الحديقة الدولية، مدينة نصر",
      hoursText: "يومياً من 12:00 ظهراً إلى 2:00 صباحاً",
      phone: "15911",
      deliveryFee: 35,
    },
    {
      code: "MARINA5",
      nameAr: "فرع مارينا العلمين",
      nameEn: "Marina 5 North Coast",
      address: "مارينا 5، لسان الوزراء، أمام فندق روتانا، الساحل الشمالي",
      hoursText: "يومياً من 2:00 مساءً إلى 4:00 صباحاً",
      phone: "15911",
      deliveryFee: 50,
    },
  ];

  const branchMap: Record<string, string> = {};
  for (const b of branchesData) {
    const rec = await prisma.branch.upsert({
      where: { code: b.code },
      update: { nameAr: b.nameAr, nameEn: b.nameEn, address: b.address, hoursText: b.hoursText, phone: b.phone, deliveryFee: b.deliveryFee },
      create: b,
    });
    branchMap[b.code] = rec.id;

    const existingTables = await prisma.diningTable.count({ where: { branchId: rec.id } });
    if (existingTables === 0) {
      const tbls = [
        ...Array.from({ length: 12 }).map((_, idx) => ({
          branchId: rec.id,
          tableNumber: String(idx + 1),
          zone: idx < 6 ? "الصالة الرئيسية" : "صالة العائلات",
          capacity: idx % 3 === 0 ? 6 : 4,
          status: "AVAILABLE",
        })),
        { branchId: rec.id, tableNumber: "VIP-1", zone: "ركن العائلات VIP", capacity: 8, status: "AVAILABLE" },
        { branchId: rec.id, tableNumber: "VIP-2", zone: "ركن العائلات VIP", capacity: 8, status: "AVAILABLE" },
      ];
      await prisma.diningTable.createMany({ data: tbls });
    }
  }

  // 3. Staff Users (Single-word usernames, Maestro immune & hidden, full 4-branch team)
  const usersSeed = [
    // Central Leadership
    { name: "م / حمزة عباس (المايسترو)", username: "maestro", passwordHash: "123456789", pin: "157230", role: "OWNER", branchId: null },
    { name: "المدير العام لشرمب زون", username: "gm", passwordHash: "Sz@9140", pin: "604812", role: "GENERAL_MANAGER", branchId: null },

    // TAGAMO5 (فرع التجمع الخامس)
    { name: "مدير فرع التجمع الخامس", username: "tagamo5", passwordHash: "Sz@3281", pin: "518290", role: "BRANCH_MANAGER", branchId: branchMap["TAGAMO5"] },
    { name: "محاسب فرع التجمع", username: "accountant", passwordHash: "Sz@2840", pin: "319482", role: "ACCOUNTANT", branchId: branchMap["TAGAMO5"] },
    { name: "كاشير 1 - التجمع", username: "cashier1", passwordHash: "Sz@7310", pin: "481920", role: "CASHIER", branchId: branchMap["TAGAMO5"] },
    { name: "كاشير 2 - التجمع", username: "cashier2", passwordHash: "Sz@8641", pin: "592031", role: "CASHIER", branchId: branchMap["TAGAMO5"] },
    { name: "كابتن صالة - التجمع", username: "waiter1", passwordHash: "Sz@1950", pin: "192837", role: "WAITER", branchId: branchMap["TAGAMO5"] },
    { name: "شيف مطبخ - التجمع", username: "chef1", passwordHash: "Sz@4029", pin: "654321", role: "KDS", branchId: branchMap["TAGAMO5"] },

    // SHERATON (فرع شيراتون)
    { name: "مدير فرع شيراتون", username: "sheraton", passwordHash: "Sz@4719", pin: "749201", role: "BRANCH_MANAGER", branchId: branchMap["SHERATON"] },
    { name: "محاسب فرع شيراتون", username: "acc_sheraton", passwordHash: "Sz@4720", pin: "749202", role: "ACCOUNTANT", branchId: branchMap["SHERATON"] },
    { name: "كاشير 1 - شيراتون", username: "cash_sheraton1", passwordHash: "Sz@4721", pin: "749203", role: "CASHIER", branchId: branchMap["SHERATON"] },
    { name: "كاشير 2 - شيراتون", username: "cash_sheraton2", passwordHash: "Sz@4722", pin: "749204", role: "CASHIER", branchId: branchMap["SHERATON"] },
    { name: "كابتن صالة - شيراتون", username: "waiter_sheraton", passwordHash: "Sz@4723", pin: "749205", role: "WAITER", branchId: branchMap["SHERATON"] },
    { name: "شيف مطبخ - شيراتون", username: "chef_sheraton", passwordHash: "Sz@4724", pin: "749206", role: "KDS", branchId: branchMap["SHERATON"] },

    // NASR_CITY (فرع مدينة نصر)
    { name: "مدير فرع مدينة نصر", username: "nasr", passwordHash: "Sz@5920", pin: "820415", role: "BRANCH_MANAGER", branchId: branchMap["NASR_CITY"] },
    { name: "محاسب فرع مدينة نصر", username: "acc_nasr", passwordHash: "Sz@5921", pin: "820416", role: "ACCOUNTANT", branchId: branchMap["NASR_CITY"] },
    { name: "كاشير 1 - مدينة نصر", username: "cash_nasr1", passwordHash: "Sz@5922", pin: "820417", role: "CASHIER", branchId: branchMap["NASR_CITY"] },
    { name: "كاشير 2 - مدينة نصر", username: "cash_nasr2", passwordHash: "Sz@5923", pin: "820418", role: "CASHIER", branchId: branchMap["NASR_CITY"] },
    { name: "كابتن صالة - مدينة نصر", username: "waiter_nasr", passwordHash: "Sz@5924", pin: "820419", role: "WAITER", branchId: branchMap["NASR_CITY"] },
    { name: "شيف مطبخ - مدينة نصر", username: "chef_nasr", passwordHash: "Sz@5925", pin: "820420", role: "KDS", branchId: branchMap["NASR_CITY"] },

    // MARINA5 (فرع مارينا العلمين)
    { name: "مدير فرع مارينا", username: "marina", passwordHash: "Sz@6482", pin: "931526", role: "BRANCH_MANAGER", branchId: branchMap["MARINA5"] },
    { name: "محاسب فرع مارينا", username: "acc_marina", passwordHash: "Sz@6483", pin: "931527", role: "ACCOUNTANT", branchId: branchMap["MARINA5"] },
    { name: "كاشير 1 - مارينا", username: "cash_marina1", passwordHash: "Sz@6484", pin: "931528", role: "CASHIER", branchId: branchMap["MARINA5"] },
    { name: "كاشير 2 - مارينا", username: "cash_marina2", passwordHash: "Sz@6485", pin: "931529", role: "CASHIER", branchId: branchMap["MARINA5"] },
    { name: "كابتن صالة - مارينا", username: "waiter_marina", passwordHash: "Sz@6486", pin: "931530", role: "WAITER", branchId: branchMap["MARINA5"] },
    { name: "شيف مطبخ - مارينا", username: "chef_marina", passwordHash: "Sz@6487", pin: "931531", role: "KDS", branchId: branchMap["MARINA5"] },
  ];

  for (const u of usersSeed) {
    await prisma.user.upsert({
      where: { username: u.username },
      update: { name: u.name, passwordHash: u.passwordHash, pin: u.pin, role: u.role, branchId: u.branchId, isActive: true },
      create: { ...u, isActive: true },
    });
  }

  const staffOnly = process.argv.includes("--staff-only");
  if (!staffOnly) {

  // 4. Raw Materials & Independent Branch Stocks
  const rawSeed = [
    { code: "RM-101", nameAr: "جمبري جامبو وبترفلاي طازج", unit: "KG", costPerUnit: 390, initStock: 85, minAlert: 18 },
    { code: "RM-102", nameAr: "جمبري مقشر مخلي", unit: "KG", costPerUnit: 340, initStock: 75, minAlert: 15 },
    { code: "RM-103", nameAr: "سبيط وكاليماري حلقات", unit: "KG", costPerUnit: 320, initStock: 50, minAlert: 12 },
    { code: "RM-104", nameAr: "فيليه قشر بياض طازج", unit: "KG", costPerUnit: 260, initStock: 65, minAlert: 15 },
    { code: "RM-105", nameAr: "كابوريا وبلح بحر", unit: "KG", costPerUnit: 180, initStock: 60, minAlert: 12 },
    { code: "RM-106", nameAr: "أرز صيادية وبهارات", unit: "KG", costPerUnit: 42, initStock: 120, minAlert: 25 },
    { code: "RM-107", nameAr: "مكرونة بنا إيطالي", unit: "KG", costPerUnit: 45, initStock: 55, minAlert: 12 },
    { code: "RM-108", nameAr: "صوصات شرمب زون وكريمة طهي", unit: "LITER", costPerUnit: 120, initStock: 55, minAlert: 10 },
    { code: "RM-109", nameAr: "عيش بلدي وفينو طازج", unit: "PIECE", costPerUnit: 6, initStock: 320, minAlert: 60 },
    { code: "RM-110", nameAr: "جرادل وأكياس حرارية وعلب تغليف", unit: "PIECE", costPerUnit: 12, initStock: 350, minAlert: 60 },
    { code: "RM-111", nameAr: "سالمون نرويجي طازج", unit: "KG", costPerUnit: 680, initStock: 25, minAlert: 6 },
    { code: "RM-112", nameAr: "استاكوزا بحرية طازجة", unit: "PIECE", costPerUnit: 360, initStock: 40, minAlert: 8 },
    { code: "RM-113", nameAr: "بطارخ وكافيار وبيض سبيط", unit: "KG", costPerUnit: 480, initStock: 22, minAlert: 5 },
    { code: "RM-114", nameAr: "ملوخية خضراء وطشة", unit: "KG", costPerUnit: 45, initStock: 35, minAlert: 8 },
    { code: "RM-115", nameAr: "بطاطس فرايز ومقبلات", unit: "KG", costPerUnit: 55, initStock: 60, minAlert: 15 },
    { code: "RM-116", nameAr: "رنجة وسلطات وطحينة", unit: "KG", costPerUnit: 95, initStock: 40, minAlert: 10 },
    { code: "RM-117", nameAr: "مشروبات وقهوة ومياه", unit: "PIECE", costPerUnit: 15, initStock: 400, minAlert: 60 },
  ];

  const matMap: Record<string, string> = {};
  for (const r of rawSeed) {
    const m = await prisma.rawMaterial.upsert({
      where: { code: r.code },
      update: { nameAr: r.nameAr, unit: r.unit, costPerUnit: r.costPerUnit },
      create: { code: r.code, nameAr: r.nameAr, unit: r.unit, costPerUnit: r.costPerUnit },
    });
    matMap[r.code] = m.id;

    for (const bId of Object.values(branchMap)) {
      await prisma.branchStock.upsert({
        where: { branchId_rawMaterialId: { branchId: bId, rawMaterialId: m.id } },
        update: {},
        create: { branchId: bId, rawMaterialId: m.id, currentStock: r.initStock, minStockAlert: r.minAlert },
      });
    }
  }

  // 5. Complete Official Shrimp Zone Menu & Recipes (11 Categories, Exact Official Prices)
  type RecipeRef = { code: string; qty: number };
  type SeedDish = {
    code: string;
    nameAr: string;
    category: string;
    price: number;
    description: string;
    imageUrl: string;
    isPopular?: boolean;
    prepStation?: string;
    recipes: RecipeRef[];
  };

  const menuSeed: SeedDish[] = [
    // ================= 1. MEALS (وجبات) =================
    {
      code: "SZ-M01",
      nameAr: "جمبري بترفلاي",
      category: "MEALS",
      price: 525,
      description: "جمبري بترفلاي متبل + أرز صيادية",
      imageUrl: "/images/menu/sz-m01.jpg",
      isPopular: true,
      recipes: [{ code: "RM-101", qty: 0.35 }, { code: "RM-106", qty: 0.25 }, { code: "RM-108", qty: 0.08 }],
    },
    {
      code: "SZ-M02",
      nameAr: "جمبري مشوي فرن",
      category: "MEALS",
      price: 495,
      description: "جمبري قشر وسط مشوي في الفرن مع خضار + أرز صيادية",
      imageUrl: "/images/menu/sz-m02.jpg",
      isPopular: true,
      recipes: [{ code: "RM-101", qty: 0.35 }, { code: "RM-106", qty: 0.25 }],
    },
    {
      code: "SZ-M03",
      nameAr: "جمبري زبده",
      category: "MEALS",
      price: 550,
      description: "جمبري مخلي مع زبدة وثوم وخضار + أرز صيادية",
      imageUrl: "/images/menu/sz-m03.jpg",
      recipes: [{ code: "RM-102", qty: 0.3 }, { code: "RM-106", qty: 0.25 }, { code: "RM-108", qty: 0.1 }],
    },
    {
      code: "SZ-M04",
      nameAr: "جمبري سويت اند ساور",
      category: "MEALS",
      price: 550,
      description: "جمبري مخلي مع صوص سويت اند ساور + أرز صيادية",
      imageUrl: "/images/menu/sz-m04.jpg",
      recipes: [{ code: "RM-102", qty: 0.3 }, { code: "RM-106", qty: 0.25 }, { code: "RM-108", qty: 0.1 }],
    },
    {
      code: "SZ-M05",
      nameAr: "جمبري مكسيكي",
      category: "MEALS",
      price: 550,
      description: "جمبري مخلي مكسيكي حار مع صوص باربكيو + أرز صيادية",
      imageUrl: "/images/menu/sz-m05.jpg",
      recipes: [{ code: "RM-102", qty: 0.3 }, { code: "RM-106", qty: 0.25 }, { code: "RM-108", qty: 0.1 }],
    },
    {
      code: "SZ-M06",
      nameAr: "جمبري اسكندراني",
      category: "MEALS",
      price: 495,
      description: "جمبري قشر على الطريقة الاسكندراني + أرز صيادية",
      imageUrl: "/images/menu/sz-m06.jpg",
      recipes: [{ code: "RM-101", qty: 0.35 }, { code: "RM-106", qty: 0.25 }],
    },
    {
      code: "SZ-M07",
      nameAr: "جمبري مقلي راس وذيل كرسبي",
      category: "MEALS",
      price: 525,
      description: "جمبري كرسبي مقلي راس وذيل + أرز صيادية",
      imageUrl: "/images/menu/sz-m07.jpg",
      recipes: [{ code: "RM-101", qty: 0.35 }, { code: "RM-106", qty: 0.25 }],
    },
    {
      code: "SZ-M08",
      nameAr: "فيليه مقلي كرسبي",
      category: "MEALS",
      price: 295,
      description: "سمك فيليه مقلي مقرمش + أرز صيادية",
      imageUrl: "/images/menu/sz-m08.jpg",
      recipes: [{ code: "RM-104", qty: 0.3 }, { code: "RM-106", qty: 0.25 }],
    },
    {
      code: "SZ-M09",
      nameAr: "فيليه تارتار",
      category: "MEALS",
      price: 325,
      description: "سمك فيليه مقلي مع صوص التارتار + أرز صيادية",
      imageUrl: "/images/menu/sz-m09.jpg",
      recipes: [{ code: "RM-104", qty: 0.3 }, { code: "RM-106", qty: 0.25 }, { code: "RM-108", qty: 0.08 }],
    },
    {
      code: "SZ-M10",
      nameAr: "سالمون بالصوص الحار - زبدة وتوم",
      category: "MEALS",
      price: 650,
      description: "سالمون مشوي مع صوص حار وزبدة وتوم + أرز صيادية",
      imageUrl: "/images/menu/sz-m10.jpg",
      isPopular: true,
      recipes: [{ code: "RM-111", qty: 0.28 }, { code: "RM-106", qty: 0.25 }, { code: "RM-108", qty: 0.08 }],
    },
    {
      code: "SZ-M11",
      nameAr: "سالمون بكريمة الليمون",
      category: "MEALS",
      price: 650,
      description: "سالمون مشوي مع صوص كريمة الليمون + أرز صيادية",
      imageUrl: "/images/menu/sz-m11.jpg",
      recipes: [{ code: "RM-111", qty: 0.28 }, { code: "RM-106", qty: 0.25 }, { code: "RM-108", qty: 0.08 }],
    },

    // ================= 2. MINI TRAYS (ميني صواني) =================
    {
      code: "SZ-MT01",
      nameAr: "ميني صينية المفتري",
      category: "MINI_TRAYS",
      price: 850,
      description: "3 جمبري بترفلاي + 3 جمبري مشوي + 2 بلح بحر + 3 جمبري راس وديل + شرمب شوت + أرز",
      imageUrl: "/images/menu/sz-mt01.jpg",
      isPopular: true,
      recipes: [{ code: "RM-101", qty: 0.45 }, { code: "RM-105", qty: 0.15 }, { code: "RM-106", qty: 0.35 }],
    },
    {
      code: "SZ-MT02",
      nameAr: "ميني صينية العتاولة",
      category: "MINI_TRAYS",
      price: 895,
      description: "3 جمبري بترفلاي + 3 جمبري راس وذيل + 5 جمبري مقلي + 2 فيليه كرسبي + 3 بلح البحر + 1 كابوريا + شرمب شوت + أرز",
      imageUrl: "/images/menu/sz-mt02.jpg",
      isPopular: true,
      recipes: [{ code: "RM-101", qty: 0.4 }, { code: "RM-104", qty: 0.2 }, { code: "RM-105", qty: 0.25 }, { code: "RM-106", qty: 0.35 }],
    },
    {
      code: "SZ-MT03",
      nameAr: "ميني صينية هاني فود",
      category: "MINI_TRAYS",
      price: 925,
      description: "5 جمبري بترفلاي + 2 جمبري راس وديل + 5 جمبري دايناميت + 1 كابوريا + 2 بلح بحر + شرمب شوت + أرز",
      imageUrl: "/images/menu/sz-mt03.jpg",
      recipes: [{ code: "RM-101", qty: 0.45 }, { code: "RM-102", qty: 0.15 }, { code: "RM-105", qty: 0.25 }, { code: "RM-106", qty: 0.35 }],
    },
    {
      code: "SZ-MT04",
      nameAr: "ميني صينية الهنا",
      category: "MINI_TRAYS",
      price: 695,
      description: "3 جمبري بترفلاي + 2 بلح + 3 جمبري راس وديل + 2 فيليه كرسبي + شرمب شوت + أرز",
      imageUrl: "/images/menu/sz-mt04.jpg",
      recipes: [{ code: "RM-101", qty: 0.3 }, { code: "RM-104", qty: 0.2 }, { code: "RM-105", qty: 0.12 }, { code: "RM-106", qty: 0.35 }],
    },

    // ================= 3. TRAYS (عرض الصواني والكيس الحراري) =================
    {
      code: "SZ-TR01",
      nameAr: "صنية يلا بينا",
      category: "TRAYS",
      price: 1600,
      description: "1/4 فيليه كرسبي + 1/4 ك جمبري مشوي + 1/4 ك جمبري بترفلاي + 1/4 ك جمبري راس وديل كرسبي + أرز",
      imageUrl: "/images/menu/sz-tr01.jpg",
      isPopular: true,
      recipes: [{ code: "RM-101", qty: 0.75 }, { code: "RM-104", qty: 0.25 }, { code: "RM-106", qty: 0.6 }],
    },
    {
      code: "SZ-TR02",
      nameAr: "صنية الفياجرا",
      category: "TRAYS",
      price: 3100,
      description: "1/2 ك جمبري مشوي + 1/2 ك جمبري بترفلاي + 1/2 ك جمبري راس وديل + 1/2 كابوريا اسكندراني + أرز",
      imageUrl: "/images/menu/sz-tr02.jpg",
      recipes: [{ code: "RM-101", qty: 1.5 }, { code: "RM-105", qty: 0.5 }, { code: "RM-106", qty: 0.8 }],
    },
    {
      code: "SZ-TR03",
      nameAr: "صنية البترفلاي",
      category: "TRAYS",
      price: 3150,
      description: "1 ك جمبري بترفلاي + 1/2 ك جمبري مشوي + 1/2 ك فيليه كرسبي + أرز",
      imageUrl: "/images/menu/sz-tr03.jpg",
      recipes: [{ code: "RM-101", qty: 1.5 }, { code: "RM-104", qty: 0.5 }, { code: "RM-106", qty: 0.8 }],
    },
    {
      code: "SZ-TR04",
      nameAr: "صنية شرمباوي",
      category: "TRAYS",
      price: 3650,
      description: "1/2 ك جمبري بترفلاي + 1/2 ك جمبري مشوي + 1/2 ك جمبري راس وديل كرسبي + 1/2 فيليه كرسبي بصوص التارتار + 1/2 بلح بحر + أرز",
      imageUrl: "/images/menu/sz-tr04.jpg",
      isPopular: true,
      recipes: [{ code: "RM-101", qty: 1.5 }, { code: "RM-104", qty: 0.5 }, { code: "RM-105", qty: 0.5 }, { code: "RM-106", qty: 0.9 }],
    },
    {
      code: "SZ-TR05",
      nameAr: "صنية هاني فود",
      category: "TRAYS",
      price: 4250,
      description: "2 استاكوزا + 1/2 ك جمبري بترفلاي + 1/4 جمبري دايناميت + 1/4 ك جمبري راس وديل كرسبي + أرز",
      imageUrl: "/images/menu/sz-tr05.jpg",
      recipes: [{ code: "RM-112", qty: 2 }, { code: "RM-101", qty: 0.75 }, { code: "RM-102", qty: 0.25 }, { code: "RM-106", qty: 0.9 }],
    },
    {
      code: "SZ-TR06",
      nameAr: "صنية مزاجنجي",
      category: "TRAYS",
      price: 4950,
      description: "1/2 جمبري مقلي راس وديل + 1/2 جمبري بترفلاي + 1/2 جمبري مشوي + 1/2 جمبري مقلي + 1 ك فيليه كرسبي + 1/2 بلح بحر + أرز",
      imageUrl: "/images/menu/sz-tr06.jpg",
      recipes: [{ code: "RM-101", qty: 2.0 }, { code: "RM-104", qty: 1.0 }, { code: "RM-105", qty: 0.5 }, { code: "RM-106", qty: 1.0 }],
    },
    {
      code: "SZ-TR07",
      nameAr: "تورتة الفورسيزون",
      category: "TRAYS",
      price: 6250,
      description: "1/2 ك جمبري بترفلاي + 1/2 جمبري مشوي + 1/2 جمبري راس وديل كرسبي + 1/2 ك جمبري مقلي + 1 ك فيليه كرسبي + 1/2 ك بلح بحر + 1 ك كابوريا + أرز",
      imageUrl: "/images/menu/sz-tr07.jpg",
      isPopular: true,
      recipes: [{ code: "RM-101", qty: 2.0 }, { code: "RM-104", qty: 1.0 }, { code: "RM-105", qty: 1.5 }, { code: "RM-106", qty: 1.2 }],
    },
    {
      code: "SZ-TR08",
      nameAr: "صنيه شرمب زون",
      category: "TRAYS",
      price: 9950,
      description: "3 استاكوزا + 1 ك جمبري بترفلاي + 1/2 جمبري مشوي + 1 ك فيليه كرسبي + 1/2 ك جمبري راس وديل + 1/2 ك سبيط كرسبي + 1/2 ك بلح بحر + 1 ك كابوريا + أرز",
      imageUrl: "/images/menu/sz-tr08.jpg",
      isPopular: true,
      recipes: [{ code: "RM-112", qty: 3 }, { code: "RM-101", qty: 2.0 }, { code: "RM-103", qty: 0.5 }, { code: "RM-104", qty: 1.0 }, { code: "RM-105", qty: 1.5 }, { code: "RM-106", qty: 1.5 }],
    },
    {
      code: "SZ-TR09",
      nameAr: "صنية المزاج العالي",
      category: "TRAYS",
      price: 4450,
      description: "2 استاكوزا + 1/2 كابوريا اسكندراني + 1/4 ك سبيط كرسبي + 1/4 بترفلاي + 1/4 ك جمبري مشوي + 1/4 بلح بحر + أرز",
      imageUrl: "/images/menu/sz-tr09.jpg",
      recipes: [{ code: "RM-112", qty: 2 }, { code: "RM-101", qty: 0.5 }, { code: "RM-103", qty: 0.25 }, { code: "RM-105", qty: 0.75 }, { code: "RM-106", qty: 0.9 }],
    },
    {
      code: "SZ-TR10",
      nameAr: "صنية عم المجال",
      category: "TRAYS",
      price: 9250,
      description: "1 ك جمبري بترفلاي + 1 ك جمبري مشوي + 1 ك جمبري راس وديل + 1/2 جمبري زبدة + 1/2 جمبري دايناميت + 1/2 بلح بحر + 1 ك فيليه كرسبي + أرز",
      imageUrl: "/images/menu/sz-tr10.jpg",
      recipes: [{ code: "RM-101", qty: 3.0 }, { code: "RM-102", qty: 1.0 }, { code: "RM-104", qty: 1.0 }, { code: "RM-105", qty: 0.5 }, { code: "RM-106", qty: 1.5 }],
    },
    {
      code: "SZ-TR11",
      nameAr: "صنية نمبر وان",
      category: "TRAYS",
      price: 10500,
      description: "1.5 ك جمبري بترفلاي + 1 ك جمبري مشوي + 1 ك جمبري راس وديل + 1/2 جمبري زبدة + 1.5 ك فيليه كرسبي + 1/2 سبيط كرسبي + 1 ك بلح بحر + أرز",
      imageUrl: "/images/menu/sz-tr11.jpg",
      recipes: [{ code: "RM-101", qty: 3.5 }, { code: "RM-102", qty: 0.5 }, { code: "RM-103", qty: 0.5 }, { code: "RM-104", qty: 1.5 }, { code: "RM-105", qty: 1.0 }, { code: "RM-106", qty: 1.8 }],
    },
    {
      code: "SZ-TR12",
      nameAr: "صنية ابن حلال",
      category: "TRAYS",
      price: 2950,
      description: "1/4 ك جمبري مشوي + 1/4 ك جمبري بترفلاي + 1/4 ك جمبري راس وذيل + 1/4 ك جمبري زبده + 1/4 ك جمبري دايناميت + 1/4 ك فيليه كرسبي + أرز",
      imageUrl: "/images/menu/sz-tr12.jpg",
      recipes: [{ code: "RM-101", qty: 0.75 }, { code: "RM-102", qty: 0.5 }, { code: "RM-104", qty: 0.25 }, { code: "RM-106", qty: 0.8 }],
    },
    {
      code: "SZ-TR13",
      nameAr: "صنية زلزال",
      category: "TRAYS",
      price: 4950,
      description: "2 استاكوزا + 1/4 ك جمبري مشوي + 1/2 ك جمبري بترفلاي + 1/4 بلح البحر + 1/4 ك جمبري راس وذيل + 1/4 ك فيليه كرسبي + 1/4 ك كابوريا + أرز",
      imageUrl: "/images/menu/sz-tr13.jpg",
      recipes: [{ code: "RM-112", qty: 2 }, { code: "RM-101", qty: 1.0 }, { code: "RM-104", qty: 0.25 }, { code: "RM-105", qty: 0.5 }, { code: "RM-106", qty: 1.0 }],
    },
    {
      code: "SZ-TR14",
      nameAr: "صنية ملوك الفسفور",
      category: "TRAYS",
      price: 14250,
      description: "5 استاكوزا + 1 ك بترفلاي + 1/2 راس وديل + 1/2 جمبري مشوي + 1/2 جمبري زبدة + 1/2 سبيط كرسبي + 1 ك فيليه كرسبي + 1 ك كابوريا + 1 ك بلح بحر + أرز",
      imageUrl: "/images/menu/sz-tr14.jpg",
      recipes: [{ code: "RM-112", qty: 5 }, { code: "RM-101", qty: 2.0 }, { code: "RM-102", qty: 0.5 }, { code: "RM-103", qty: 0.5 }, { code: "RM-104", qty: 1.0 }, { code: "RM-105", qty: 2.0 }, { code: "RM-106", qty: 2.0 }],
    },
    {
      code: "SZ-TR15",
      nameAr: "صنية المماليك",
      category: "TRAYS",
      price: 19500,
      description: "8 استاكوزا + 1.5 ك جمبري بترفلاي + 1 ك جمبري راس وديل كرسبي + 1 ك جمبري اسكندراني + 1/2 جمبري زبدة + 1 ك فيليه كرسبي + 1.5 ك كابوريا اسكندراني + أرز",
      imageUrl: "/images/menu/sz-tr15.jpg",
      recipes: [{ code: "RM-112", qty: 8 }, { code: "RM-101", qty: 3.5 }, { code: "RM-102", qty: 0.5 }, { code: "RM-104", qty: 1.0 }, { code: "RM-105", qty: 1.5 }, { code: "RM-106", qty: 2.5 }],
    },
    {
      code: "SZ-TR16",
      nameAr: "صنية كينج زون",
      category: "TRAYS",
      price: 17950,
      description: "6 استاكوزا + 1 ك بترفلاي + 1 ك راس وديل + 1 ك جمبري مشوي + 1 ك سبيط كرسبي + 1/2 جمبري زبدة + 1 ك فيليه كرسبي + 1 ك كابوريا + 1 ك بلح بحر + أرز",
      imageUrl: "/images/menu/sz-tr16.jpg",
      recipes: [{ code: "RM-112", qty: 6 }, { code: "RM-101", qty: 3.0 }, { code: "RM-102", qty: 0.5 }, { code: "RM-103", qty: 1.0 }, { code: "RM-104", qty: 1.0 }, { code: "RM-105", qty: 2.0 }, { code: "RM-106", qty: 2.2 }],
    },
    {
      code: "SZ-TR17",
      nameAr: "الكيس الحراري",
      category: "TRAYS",
      price: 1750,
      description: "3/4 جمبري + 1/4 ك بلح بحر + أرز",
      imageUrl: "/images/menu/sz-tr17.jpg",
      isPopular: true,
      recipes: [{ code: "RM-101", qty: 0.75 }, { code: "RM-105", qty: 0.25 }, { code: "RM-106", qty: 0.5 }, { code: "RM-110", qty: 1 }],
    },

    // ================= 4. TAGINES (الطواجن) =================
    {
      code: "SZ-TG01",
      nameAr: "طاجن ديناميت",
      category: "TAGINES",
      price: 695,
      description: "بيض سبيط - جمبري - سبيط بصوص الديناميت في الفرن",
      imageUrl: "/images/menu/sz-tg01.jpg",
      isPopular: true,
      recipes: [{ code: "RM-102", qty: 0.25 }, { code: "RM-103", qty: 0.15 }, { code: "RM-113", qty: 0.15 }, { code: "RM-108", qty: 0.15 }],
    },
    {
      code: "SZ-TG02",
      nameAr: "طاجن كافيار",
      category: "TAGINES",
      price: 850,
      description: "كافيار - فليه - جمبري - بلح بحر - سبيط",
      imageUrl: "/images/menu/sz-tg02.jpg",
      isPopular: true,
      recipes: [{ code: "RM-102", qty: 0.25 }, { code: "RM-103", qty: 0.15 }, { code: "RM-104", qty: 0.15 }, { code: "RM-105", qty: 0.15 }, { code: "RM-113", qty: 0.2 }],
    },
    {
      code: "SZ-TG03",
      nameAr: "طاجن بيض سبيط",
      category: "TAGINES",
      price: 750,
      description: "طاجن بيض سبيط طازج بالخلطة المميزة في الفرن",
      imageUrl: "/images/menu/sz-tg03.jpg",
      recipes: [{ code: "RM-113", qty: 0.35 }, { code: "RM-108", qty: 0.15 }],
    },
    {
      code: "SZ-TG04",
      nameAr: "طاجن جمبري وايت صوص",
      category: "TAGINES",
      price: 695,
      description: "جمبري مخلي بالكريمة الغنية والوايت صوص",
      imageUrl: "/images/menu/sz-tg04.jpg",
      recipes: [{ code: "RM-102", qty: 0.32 }, { code: "RM-108", qty: 0.2 }],
    },
    {
      code: "SZ-TG05",
      nameAr: "طاجن هاني فود",
      category: "TAGINES",
      price: 750,
      description: "بلح بحر - كابوريا - بيض سبيط - جمبري - سبيط",
      imageUrl: "/images/menu/sz-tg05.jpg",
      recipes: [{ code: "RM-102", qty: 0.2 }, { code: "RM-103", qty: 0.15 }, { code: "RM-105", qty: 0.25 }, { code: "RM-113", qty: 0.12 }],
    },
    {
      code: "SZ-TG06",
      nameAr: "طاجن جمبري صياديه",
      category: "TAGINES",
      price: 625,
      description: "جمبري بصلصة الصيادية الإسكندراني في الفرن",
      imageUrl: "/images/menu/sz-tg06.jpg",
      recipes: [{ code: "RM-102", qty: 0.3 }, { code: "RM-108", qty: 0.15 }],
    },
    {
      code: "SZ-TG07",
      nameAr: "طاجن سي فود وايت صوص",
      category: "TAGINES",
      price: 625,
      description: "تشكيلة سي فود فاخرة بالكريمة والوايت صوص",
      imageUrl: "/images/menu/sz-tg07.jpg",
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-103", qty: 0.15 }, { code: "RM-104", qty: 0.15 }, { code: "RM-108", qty: 0.2 }],
    },
    {
      code: "SZ-TG08",
      nameAr: "طاجن سي فود صياديه",
      category: "TAGINES",
      price: 625,
      description: "تشكيلة سي فود بالصيادية المصرية في الفرن",
      imageUrl: "/images/menu/sz-tg08.jpg",
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-103", qty: 0.15 }, { code: "RM-104", qty: 0.15 }],
    },
    {
      code: "SZ-TG09",
      nameAr: "طاجن جمبري بالمايونيز والموتزاريلا",
      category: "TAGINES",
      price: 695,
      description: "جمبري مقلي غرقان في المايونيز والموتزاريلا على الأرز",
      imageUrl: "/images/menu/sz-tg09.jpg",
      isPopular: true,
      recipes: [{ code: "RM-102", qty: 0.3 }, { code: "RM-106", qty: 0.2 }, { code: "RM-108", qty: 0.2 }],
    },
    {
      code: "SZ-TG10",
      nameAr: "طاجن الوحش ابو سمنة بلدي",
      category: "TAGINES",
      price: 650,
      description: "بيض سبيط - جمبري - سبيط - فيليه بالسمنة البلدي",
      imageUrl: "/images/menu/sz-tg10.jpg",
      recipes: [{ code: "RM-102", qty: 0.2 }, { code: "RM-103", qty: 0.15 }, { code: "RM-104", qty: 0.15 }, { code: "RM-113", qty: 0.15 }],
    },
    {
      code: "SZ-TG11",
      nameAr: "طاجن القنبلة",
      category: "TAGINES",
      price: 550,
      description: "جمبري - سبيط - بطارخ - بيض سبيط - فيليه",
      imageUrl: "/images/menu/sz-tg11.jpg",
      isPopular: true,
      recipes: [{ code: "RM-102", qty: 0.2 }, { code: "RM-103", qty: 0.15 }, { code: "RM-104", qty: 0.12 }, { code: "RM-113", qty: 0.15 }],
    },

    // ================= 5. SOUPS (الشوربة والملوخية) =================
    {
      code: "SZ-SP01",
      nameAr: "شوربة جمبري بيسك",
      category: "SOUPS",
      price: 295,
      description: "شوربة جمبري بيسك غنية بالنكهة البحرية",
      imageUrl: "/images/menu/sz-sp01.jpg",
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-108", qty: 0.12 }],
    },
    {
      code: "SZ-SP02",
      nameAr: "شوربة سي فود بالكريمة",
      category: "SOUPS",
      price: 325,
      description: "جمبري وسبيط وفيليه وكابوريا في مرق السي فود بالكريمة",
      imageUrl: "/images/menu/sz-sp02.jpg",
      isPopular: true,
      recipes: [{ code: "RM-102", qty: 0.15 }, { code: "RM-103", qty: 0.12 }, { code: "RM-104", qty: 0.1 }, { code: "RM-108", qty: 0.15 }],
    },
    {
      code: "SZ-SP03",
      nameAr: "شوربة هاني فود",
      category: "SOUPS",
      price: 650,
      description: "شوربة شرمب زون المميزة بالسي فود الكامل والكريمة",
      imageUrl: "/images/menu/sz-sp03.jpg",
      recipes: [{ code: "RM-102", qty: 0.25 }, { code: "RM-103", qty: 0.15 }, { code: "RM-105", qty: 0.2 }, { code: "RM-113", qty: 0.1 }],
    },
    {
      code: "SZ-SP04",
      nameAr: "ملوخية بالجمبري",
      category: "SOUPS",
      price: 260,
      description: "ملوخية مصرية خضراء محضرة بالجمبري الطازج والطشة",
      imageUrl: "/images/menu/sz-sp04.jpg",
      isPopular: true,
      recipes: [{ code: "RM-102", qty: 0.2 }, { code: "RM-114", qty: 0.3 }],
    },
    {
      code: "SZ-SP05",
      nameAr: "شرمب شوت",
      category: "SOUPS",
      price: 45,
      description: "كوب مرق جمبري بالخلطة البحرية الساخنة",
      imageUrl: "/images/menu/sz-sp05.jpg",
      recipes: [{ code: "RM-102", qty: 0.05 }],
    },
    {
      code: "SZ-SP06",
      nameAr: "توت كوليسترول",
      category: "SOUPS",
      price: 25,
      description: "شوت بحري خاص سريع التحضير",
      imageUrl: "/images/menu/sz-sp06.jpg",
      recipes: [],
    },

    // ================= 6. PASTA (الباستا) =================
    {
      code: "SZ-PS01",
      nameAr: "باستا فرن جمبري كريمة موتزاريلا",
      category: "PASTA",
      price: 450,
      description: "مكرونة بالجمبري وصوص الكريمة وموتزاريلا ذائبة في الفرن",
      imageUrl: "/images/menu/sz-ps01.jpg",
      recipes: [{ code: "RM-102", qty: 0.22 }, { code: "RM-107", qty: 0.28 }, { code: "RM-108", qty: 0.2 }],
    },
    {
      code: "SZ-PS02",
      nameAr: "باستا فرن سي فود كريمة موتزاريلا",
      category: "PASTA",
      price: 495,
      description: "مكرونة بالسي فود المتنوع والكريمة والموتزاريلا في الفرن",
      imageUrl: "/images/menu/sz-ps02.jpg",
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-103", qty: 0.12 }, { code: "RM-107", qty: 0.28 }, { code: "RM-108", qty: 0.2 }],
    },
    {
      code: "SZ-PS03",
      nameAr: "باستا ريد صوص بالجمبري",
      category: "PASTA",
      price: 395,
      description: "مكرونة بالصلصة الحمراء الإيطالية مع الجمبري",
      imageUrl: "/images/menu/sz-ps03.jpg",
      recipes: [{ code: "RM-102", qty: 0.22 }, { code: "RM-107", qty: 0.28 }],
    },
    {
      code: "SZ-PS04",
      nameAr: "باستا فرن جمبري ميكس تشيز",
      category: "PASTA",
      price: 495,
      description: "طاجن باستا فرن بالجمبري وميكس الأجبان",
      imageUrl: "/images/menu/sz-ps04.jpg",
      recipes: [{ code: "RM-102", qty: 0.22 }, { code: "RM-107", qty: 0.28 }, { code: "RM-108", qty: 0.22 }],
    },
    {
      code: "SZ-PS05",
      nameAr: "باستا الفريدو جمبري",
      category: "PASTA",
      price: 425,
      description: "مكرونة ألفريدو بالوايت صوص والجمبري الطازج",
      imageUrl: "/images/menu/sz-ps05.jpg",
      isPopular: true,
      recipes: [{ code: "RM-102", qty: 0.22 }, { code: "RM-107", qty: 0.28 }, { code: "RM-108", qty: 0.2 }],
    },
    {
      code: "SZ-PS06",
      nameAr: "باستا الفريدو بالكافيار",
      category: "PASTA",
      price: 795,
      description: "باستا ألفريدو فاخرة مع الكافيار والسي فود",
      imageUrl: "/images/menu/sz-ps06.jpg",
      recipes: [{ code: "RM-102", qty: 0.2 }, { code: "RM-113", qty: 0.15 }, { code: "RM-107", qty: 0.28 }, { code: "RM-108", qty: 0.2 }],
    },
    {
      code: "SZ-PS07",
      nameAr: "باستا هاني فود",
      category: "PASTA",
      price: 595,
      description: "جمبري - بلح بحر - سبيط - كريمة",
      imageUrl: "/images/menu/sz-ps07.jpg",
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-103", qty: 0.12 }, { code: "RM-105", qty: 0.15 }, { code: "RM-107", qty: 0.28 }, { code: "RM-108", qty: 0.2 }],
    },

    // ================= 7. RICE (الأرز) =================
    {
      code: "SZ-RC01",
      nameAr: "ارز صياديه ساده",
      category: "RICE",
      price: 60,
      description: "أرز صيادية مصري مبهر على الطريقة الأصلية",
      imageUrl: "/images/menu/sz-rc01.jpg",
      recipes: [{ code: "RM-106", qty: 0.25 }],
    },
    {
      code: "SZ-RC02",
      nameAr: "ارز جمبري دايناميت (وسط)",
      category: "RICE",
      price: 250,
      description: "أرز صيادية مع قطع جمبري مقرمش وصوص دايناميت - حجم وسط",
      imageUrl: "/images/menu/sz-rc02.jpg",
      isPopular: true,
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-106", qty: 0.28 }, { code: "RM-108", qty: 0.08 }],
    },
    {
      code: "SZ-RC03",
      nameAr: "ارز جمبري دايناميت (كبير)",
      category: "RICE",
      price: 320,
      description: "أرز صيادية مع قطع جمبري مقرمش وصوص دايناميت - حجم كبير",
      imageUrl: "/images/menu/sz-rc02.jpg",
      recipes: [{ code: "RM-102", qty: 0.25 }, { code: "RM-106", qty: 0.4 }, { code: "RM-108", qty: 0.1 }],
    },
    {
      code: "SZ-RC04",
      nameAr: "ارز جمبري تارتار (وسط)",
      category: "RICE",
      price: 250,
      description: "أرز صيادية مع جمبري وصوص تارتار - حجم وسط",
      imageUrl: "/images/menu/sz-rc04.jpg",
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-106", qty: 0.28 }, { code: "RM-108", qty: 0.08 }],
    },
    {
      code: "SZ-RC05",
      nameAr: "ارز جمبري تارتار (كبير)",
      category: "RICE",
      price: 320,
      description: "أرز صيادية مع جمبري وصوص تارتار - حجم كبير",
      imageUrl: "/images/menu/sz-rc04.jpg",
      recipes: [{ code: "RM-102", qty: 0.25 }, { code: "RM-106", qty: 0.4 }, { code: "RM-108", qty: 0.1 }],
    },
    {
      code: "SZ-RC06",
      nameAr: "ارز جمبري بصوص البترفلاي (وسط)",
      category: "RICE",
      price: 250,
      description: "أرز صيادية مع جمبري وصوص بترفلاي - حجم وسط",
      imageUrl: "/images/menu/sz-rc06.jpg",
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-106", qty: 0.28 }, { code: "RM-108", qty: 0.08 }],
    },
    {
      code: "SZ-RC07",
      nameAr: "ارز جمبري بصوص البترفلاي (كبير)",
      category: "RICE",
      price: 320,
      description: "أرز صيادية مع جمبري وصوص بترفلاي - حجم كبير",
      imageUrl: "/images/menu/sz-rc06.jpg",
      recipes: [{ code: "RM-102", qty: 0.25 }, { code: "RM-106", qty: 0.4 }, { code: "RM-108", qty: 0.1 }],
    },
    {
      code: "SZ-RC08",
      nameAr: "ارز جمبري مقلي (وسط)",
      category: "RICE",
      price: 250,
      description: "أرز صيادية مع جمبري مقلي كرسبي - حجم وسط",
      imageUrl: "/images/menu/sz-rc08.jpg",
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-106", qty: 0.28 }],
    },
    {
      code: "SZ-RC09",
      nameAr: "ارز جمبري مقلي (كبير)",
      category: "RICE",
      price: 320,
      description: "أرز صيادية مع جمبري مقلي كرسبي - حجم كبير",
      imageUrl: "/images/menu/sz-rc08.jpg",
      recipes: [{ code: "RM-102", qty: 0.25 }, { code: "RM-106", qty: 0.4 }],
    },
    {
      code: "SZ-RC10",
      nameAr: "أرز فليه كرسبي (وسط)",
      category: "RICE",
      price: 160,
      description: "أرز صيادية مع قطع سمك فيليه كرسبي - حجم وسط",
      imageUrl: "/images/menu/sz-rc10.jpg",
      recipes: [{ code: "RM-104", qty: 0.18 }, { code: "RM-106", qty: 0.28 }],
    },
    {
      code: "SZ-RC11",
      nameAr: "أرز فليه كرسبي (كبير)",
      category: "RICE",
      price: 190,
      description: "أرز صيادية مع قطع سمك فيليه كرسبي - حجم كبير",
      imageUrl: "/images/menu/sz-rc10.jpg",
      recipes: [{ code: "RM-104", qty: 0.24 }, { code: "RM-106", qty: 0.38 }],
    },

    // ================= 8. SANDWICHES (الساندوتشات: بلدي / فينو) =================
    {
      code: "SZ-SW01",
      nameAr: "ساندوتش جمبري دايناميت حار (بلدي)",
      category: "SANDWICHES",
      price: 165,
      description: "جمبري مقرمش بصوص الدايناميت الحار في عيش بلدي طازج",
      imageUrl: "/images/menu/sz-sw01.jpg",
      isPopular: true,
      recipes: [{ code: "RM-102", qty: 0.15 }, { code: "RM-108", qty: 0.06 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW02",
      nameAr: "ساندوتش جمبري دايناميت حار (فينو)",
      category: "SANDWICHES",
      price: 195,
      description: "جمبري مقرمش بصوص الدايناميت الحار في عيش فينو فرنساوي",
      imageUrl: "/images/menu/sz-sw01.jpg",
      isPopular: true,
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-108", qty: 0.07 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW03",
      nameAr: "ساندوتش جمبري تارتار (بلدي)",
      category: "SANDWICHES",
      price: 165,
      description: "جمبري مع صوص التارتار في عيش بلدي",
      imageUrl: "/images/menu/sz-sw03.jpg",
      recipes: [{ code: "RM-102", qty: 0.15 }, { code: "RM-108", qty: 0.06 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW04",
      nameAr: "ساندوتش جمبري تارتار (فينو)",
      category: "SANDWICHES",
      price: 195,
      description: "جمبري مع صوص التارتار في عيش فينو",
      imageUrl: "/images/menu/sz-sw03.jpg",
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-108", qty: 0.07 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW05",
      nameAr: "ساندوتش جمبري بالمايونيز (بلدي)",
      category: "SANDWICHES",
      price: 165,
      description: "جمبري بالمايونيز في عيش بلدي",
      imageUrl: "/images/menu/sz-sw05.jpg",
      recipes: [{ code: "RM-102", qty: 0.15 }, { code: "RM-108", qty: 0.06 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW06",
      nameAr: "ساندوتش جمبري بالمايونيز (فينو)",
      category: "SANDWICHES",
      price: 195,
      description: "جمبري بالمايونيز في عيش فينو",
      imageUrl: "/images/menu/sz-sw05.jpg",
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-108", qty: 0.07 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW07",
      nameAr: "ساندوتش جمبري حار بالجبنة (بلدي)",
      category: "SANDWICHES",
      price: 165,
      description: "جمبري حار مع صوص الجبنة في عيش بلدي",
      imageUrl: "/images/menu/sz-sw07.jpg",
      recipes: [{ code: "RM-102", qty: 0.15 }, { code: "RM-108", qty: 0.06 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW08",
      nameAr: "ساندوتش جمبري حار بالجبنة (فينو)",
      category: "SANDWICHES",
      price: 195,
      description: "جمبري حار مع صوص الجبنة في عيش فينو",
      imageUrl: "/images/menu/sz-sw07.jpg",
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-108", qty: 0.07 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW09",
      nameAr: "ساندوتش جمبري مقلي (بلدي)",
      category: "SANDWICHES",
      price: 165,
      description: "جمبري مقلي ذهبي في عيش بلدي",
      imageUrl: "/images/menu/sz-sw09.jpg",
      recipes: [{ code: "RM-102", qty: 0.15 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW10",
      nameAr: "ساندوتش جمبري مقلي (فينو)",
      category: "SANDWICHES",
      price: 195,
      description: "جمبري مقلي ذهبي في عيش فينو",
      imageUrl: "/images/menu/sz-sw09.jpg",
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW11",
      nameAr: "ساندوتش جمبري كرسبي (بلدي)",
      category: "SANDWICHES",
      price: 165,
      description: "جمبري كرسبي مقرمش في عيش بلدي",
      imageUrl: "/images/menu/sz-sw11.jpg",
      recipes: [{ code: "RM-102", qty: 0.15 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW12",
      nameAr: "ساندوتش جمبري كرسبي (فينو)",
      category: "SANDWICHES",
      price: 195,
      description: "جمبري كرسبي مقرمش في عيش فينو",
      imageUrl: "/images/menu/sz-sw11.jpg",
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW13",
      nameAr: "ساندوتش جمبري فاهيتا (بلدي)",
      category: "SANDWICHES",
      price: 165,
      description: "جمبري فاهيتا مع الفلفل والألوان في عيش بلدي",
      imageUrl: "/images/menu/sz-sw13.jpg",
      recipes: [{ code: "RM-102", qty: 0.15 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW14",
      nameAr: "ساندوتش جمبري فاهيتا (فينو)",
      category: "SANDWICHES",
      price: 195,
      description: "جمبري فاهيتا مع الفلفل والألوان في عيش فينو",
      imageUrl: "/images/menu/sz-sw13.jpg",
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW15",
      nameAr: "ساندوتش جمبري بصوص البترفلاي (بلدي)",
      category: "SANDWICHES",
      price: 165,
      description: "جمبري مع صوص البترفلاي الخاص في عيش بلدي",
      imageUrl: "/images/menu/sz-sw15.jpg",
      recipes: [{ code: "RM-102", qty: 0.15 }, { code: "RM-108", qty: 0.06 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW16",
      nameAr: "ساندوتش جمبري بصوص البترفلاي (فينو)",
      category: "SANDWICHES",
      price: 195,
      description: "جمبري مع صوص البترفلاي الخاص في عيش فينو",
      imageUrl: "/images/menu/sz-sw15.jpg",
      recipes: [{ code: "RM-102", qty: 0.18 }, { code: "RM-108", qty: 0.07 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW17",
      nameAr: "ساندوتش بطارخ بيض سبيط (بلدي)",
      category: "SANDWICHES",
      price: 185,
      description: "بطارخ وبيض سبيط متبل في عيش بلدي",
      imageUrl: "/images/menu/sz-sw17.jpg",
      recipes: [{ code: "RM-113", qty: 0.15 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW18",
      nameAr: "ساندوتش بطارخ بيض سبيط (فينو)",
      category: "SANDWICHES",
      price: 220,
      description: "بطارخ وبيض سبيط متبل في عيش فينو",
      imageUrl: "/images/menu/sz-sw17.jpg",
      recipes: [{ code: "RM-113", qty: 0.18 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW19",
      nameAr: "ساندوتش سبيط كرسبي (بلدي)",
      category: "SANDWICHES",
      price: 185,
      description: "حلقات سبيط كرسبي مقرمشة في عيش بلدي",
      imageUrl: "/images/menu/sz-sw19.jpg",
      recipes: [{ code: "RM-103", qty: 0.18 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW20",
      nameAr: "ساندوتش سبيط كرسبي (فينو)",
      category: "SANDWICHES",
      price: 220,
      description: "حلقات سبيط كرسبي مقرمشة في عيش فينو",
      imageUrl: "/images/menu/sz-sw19.jpg",
      recipes: [{ code: "RM-103", qty: 0.22 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW21",
      nameAr: "ساندوتش سمك فليه كرسبي (بلدي)",
      category: "SANDWICHES",
      price: 95,
      description: "سمك فيليه كرسبي مقرمش في عيش بلدي",
      imageUrl: "/images/menu/sz-sw21.jpg",
      recipes: [{ code: "RM-104", qty: 0.15 }, { code: "RM-109", qty: 1 }],
    },
    {
      code: "SZ-SW22",
      nameAr: "ساندوتش سمك فليه كرسبي (فينو)",
      category: "SANDWICHES",
      price: 125,
      description: "سمك فيليه كرسبي مقرمش في عيش فينو",
      imageUrl: "/images/menu/sz-sw21.jpg",
      recipes: [{ code: "RM-104", qty: 0.18 }, { code: "RM-109", qty: 1 }],
    },

    // ================= 9. SALADS_SAUCES (السلطات والصوصات) =================
    {
      code: "SZ-SL01",
      nameAr: "طحينة",
      category: "SALADS_SAUCES",
      price: 45,
      description: "سلطة طحينة بالخل والثوم والكمون",
      imageUrl: "/images/menu/sz-sl01.jpg",
      recipes: [{ code: "RM-116", qty: 0.12 }],
    },
    {
      code: "SZ-SL02",
      nameAr: "بابا غنوج",
      category: "SALADS_SAUCES",
      price: 50,
      description: "باذنجان مشوي بالطحينة والتوابل",
      imageUrl: "/images/menu/sz-sl02.jpg",
      recipes: [{ code: "RM-116", qty: 0.15 }],
    },
    {
      code: "SZ-SL03",
      nameAr: "سلطه خضرا",
      category: "SALADS_SAUCES",
      price: 45,
      description: "سلطة خضراء بلدي طازجة",
      imageUrl: "/images/menu/sz-sl03.jpg",
      recipes: [{ code: "RM-116", qty: 0.15 }],
    },
    {
      code: "SZ-SL04",
      nameAr: "مخلل",
      category: "SALADS_SAUCES",
      price: 30,
      description: "تشكيلة مخلل بيتي",
      imageUrl: "/images/menu/sz-sl04.jpg",
      recipes: [{ code: "RM-116", qty: 0.1 }],
    },
    {
      code: "SZ-SL05",
      nameAr: "سلطة رنجة",
      category: "SALADS_SAUCES",
      price: 110,
      description: "سلطة رنجة مدخنة بالطحينة والبصل والفلفل",
      imageUrl: "/images/menu/sz-sl05.jpg",
      recipes: [{ code: "RM-116", qty: 0.25 }],
    },
    {
      code: "SZ-SL06",
      nameAr: "رنجة بالكافيار",
      category: "SALADS_SAUCES",
      price: 220,
      description: "رنجة فاخرة مزينة بالكافيار",
      imageUrl: "/images/menu/sz-sl06.jpg",
      recipes: [{ code: "RM-116", qty: 0.25 }, { code: "RM-113", qty: 0.08 }],
    },
    {
      code: "SZ-SL07",
      nameAr: "ثوميه",
      category: "SALADS_SAUCES",
      price: 40,
      description: "صوص ثومية كريمي",
      imageUrl: "/images/menu/sz-sl07.jpg",
      recipes: [{ code: "RM-108", qty: 0.08 }],
    },
    {
      code: "SZ-SL08",
      nameAr: "باذنجان مخلل",
      category: "SALADS_SAUCES",
      price: 40,
      description: "باذنجان مخلل بالتتبيلة الحمراء والليمون",
      imageUrl: "/images/menu/sz-sl08.jpg",
      recipes: [{ code: "RM-116", qty: 0.15 }],
    },
    {
      code: "SZ-SL09",
      nameAr: "صوص دايناميت",
      category: "SALADS_SAUCES",
      price: 50,
      description: "صوص دايناميت شرمب زون الحار",
      imageUrl: "/images/menu/sz-sl09.jpg",
      recipes: [{ code: "RM-108", qty: 0.1 }],
    },
    {
      code: "SZ-SL10",
      nameAr: "صوص باربكيو",
      category: "SALADS_SAUCES",
      price: 50,
      description: "صوص باربكيو مدخن",
      imageUrl: "/images/menu/sz-sl10.jpg",
      recipes: [{ code: "RM-108", qty: 0.1 }],
    },
    {
      code: "SZ-SL11",
      nameAr: "صوص سويت اند ساور",
      category: "SALADS_SAUCES",
      price: 50,
      description: "صوص سويت اند ساور الأصلي",
      imageUrl: "/images/menu/sz-sl11.jpg",
      recipes: [{ code: "RM-108", qty: 0.1 }],
    },
    {
      code: "SZ-SL12",
      nameAr: "صوص تارتار",
      category: "SALADS_SAUCES",
      price: 50,
      description: "صوص التارتار للأسماك والمقليات",
      imageUrl: "/images/menu/sz-sl12.jpg",
      recipes: [{ code: "RM-108", qty: 0.1 }],
    },
    {
      code: "SZ-SL13",
      nameAr: "صوص بترفلاي",
      category: "SALADS_SAUCES",
      price: 50,
      description: "صوص بترفلاي الزبدة والتوابل الخاص",
      imageUrl: "/images/menu/sz-sl13.jpg",
      recipes: [{ code: "RM-108", qty: 0.1 }],
    },
    {
      code: "SZ-SL14",
      nameAr: "جرجير وليمون وفلفل",
      category: "SALADS_SAUCES",
      price: 25,
      description: "طبق جرجير طازج مع شرائح ليمون وفلفل",
      imageUrl: "/images/menu/sz-sl14.jpg",
      recipes: [],
    },
    {
      code: "SZ-SL15",
      nameAr: "صوص بهاريز",
      category: "SALADS_SAUCES",
      price: 125,
      description: "صوص البهاريز البحري المركز الغني",
      imageUrl: "/images/menu/sz-sl15.jpg",
      recipes: [{ code: "RM-108", qty: 0.2 }],
    },
    {
      code: "SZ-SL16",
      nameAr: "كفر عيش",
      category: "SALADS_SAUCES",
      price: 20,
      description: "سلة عيش بلدي أو محمص",
      imageUrl: "/images/menu/sz-sl16.jpg",
      recipes: [{ code: "RM-109", qty: 2 }],
    },

    // ================= 10. APPETIZERS (مقبلات) =================
    {
      code: "SZ-AP01",
      nameAr: "فرايز",
      category: "APPETIZERS",
      price: 60,
      description: "بطاطس فرايز ذهبية مقرمشة",
      imageUrl: "/images/menu/sz-ap01.jpg",
      recipes: [{ code: "RM-115", qty: 0.25 }],
    },
    {
      code: "SZ-AP02",
      nameAr: "فرايز مكس صوصات",
      category: "APPETIZERS",
      price: 110,
      description: "بطاطس فرايز مغطاة بمكس صوصات شرمب زون",
      imageUrl: "/images/menu/sz-ap02.jpg",
      recipes: [{ code: "RM-115", qty: 0.25 }, { code: "RM-108", qty: 0.1 }],
    },
    {
      code: "SZ-AP03",
      nameAr: "فرايز شرمب دايناميت",
      category: "APPETIZERS",
      price: 295,
      description: "بطاطس فرايز مع جمبري مقرمش وصوص دايناميت",
      imageUrl: "/images/menu/sz-ap03.jpg",
      isPopular: true,
      recipes: [{ code: "RM-115", qty: 0.25 }, { code: "RM-102", qty: 0.18 }, { code: "RM-108", qty: 0.12 }],
    },
    {
      code: "SZ-AP04",
      nameAr: "شرمب دايناميت",
      category: "APPETIZERS",
      price: 250,
      description: "طبق جمبري دايناميت مقرمش غرقان في الصوص",
      imageUrl: "/images/menu/sz-ap04.jpg",
      isPopular: true,
      recipes: [{ code: "RM-102", qty: 0.22 }, { code: "RM-108", qty: 0.1 }],
    },
    {
      code: "SZ-AP05",
      nameAr: "شرمب تارتار",
      category: "APPETIZERS",
      price: 250,
      description: "طبق جمبري مقرمش مع صوص التارتار",
      imageUrl: "/images/menu/sz-ap05.jpg",
      recipes: [{ code: "RM-102", qty: 0.22 }, { code: "RM-108", qty: 0.1 }],
    },
    {
      code: "SZ-AP06",
      nameAr: "شرمب مايونيز",
      category: "APPETIZERS",
      price: 250,
      description: "طبق جمبري مقرمش مع المايونيز",
      imageUrl: "/images/menu/sz-ap06.jpg",
      recipes: [{ code: "RM-102", qty: 0.22 }, { code: "RM-108", qty: 0.1 }],
    },

    // ================= 11. DRINKS (مشروبات) =================
    {
      code: "SZ-DR01",
      nameAr: "مشروب غازي",
      category: "DRINKS",
      price: 30,
      description: "كانز مثلج يُقدم مع وجبتك",
      imageUrl: "/images/menu/sz-dr01.jpg",
      prepStation: "DRINKS",
      recipes: [{ code: "RM-117", qty: 1 }],
    },
    {
      code: "SZ-DR02",
      nameAr: "مياه",
      category: "DRINKS",
      price: 20,
      description: "زجاجة مياه معدنية باردة",
      imageUrl: "/images/menu/sz-dr02.jpg",
      prepStation: "DRINKS",
      recipes: [{ code: "RM-117", qty: 1 }],
    },
    {
      code: "SZ-DR03",
      nameAr: "ليمون نعناع",
      category: "DRINKS",
      price: 50,
      description: "عصير ليمون فريش بالنعناع والثلج",
      imageUrl: "/images/menu/sz-dr03.jpg",
      prepStation: "DRINKS",
      recipes: [{ code: "RM-117", qty: 1 }],
    },
    {
      code: "SZ-DR04",
      nameAr: "شاي",
      category: "DRINKS",
      price: 25,
      description: "شاي ساخن على المزاج",
      imageUrl: "/images/menu/sz-dr04.jpg",
      prepStation: "DRINKS",
      recipes: [],
    },
    {
      code: "SZ-DR05",
      nameAr: "قهوه",
      category: "DRINKS",
      price: 40,
      description: "قهوة تركي مظبوطة على الفحم أو السبرتاية",
      imageUrl: "/images/menu/sz-dr05.jpg",
      prepStation: "DRINKS",
      recipes: [],
    },
    {
      code: "SZ-DR06",
      nameAr: "اسبريسو",
      category: "DRINKS",
      price: 60,
      description: "شوت إسبريسو طازج",
      imageUrl: "/images/menu/sz-dr06.jpg",
      prepStation: "DRINKS",
      recipes: [],
    },
  ];

  const validCodes = menuSeed.map((m) => m.code);

  // Clean up old placeholder items safely
  await prisma.menuItem.deleteMany({
    where: {
      code: { notIn: validCodes },
      orderItems: { none: {} },
    },
  });
  await prisma.menuItem.updateMany({
    where: {
      code: { notIn: validCodes },
    },
    data: { isAvailable: false },
  });

  for (let i = 0; i < menuSeed.length; i++) {
    const ms = menuSeed[i];
    const created = await prisma.menuItem.upsert({
      where: { code: ms.code },
      update: {
        nameAr: ms.nameAr,
        category: ms.category,
        price: ms.price,
        description: ms.description,
        imageUrl: ms.imageUrl,
        prepStation: ms.prepStation || "KITCHEN",
        isPopular: Boolean(ms.isPopular),
        isAvailable: true,
        sortOrder: i + 1,
      },
      create: {
        code: ms.code,
        nameAr: ms.nameAr,
        category: ms.category,
        price: ms.price,
        description: ms.description,
        imageUrl: ms.imageUrl,
        prepStation: ms.prepStation || "KITCHEN",
        isPopular: Boolean(ms.isPopular),
        isAvailable: true,
        sortOrder: i + 1,
      },
    });

    for (const r of ms.recipes) {
      const rmId = matMap[r.code];
      if (!rmId) continue;
      await prisma.recipeItem.upsert({
        where: { menuItemId_rawMaterialId: { menuItemId: created.id, rawMaterialId: rmId } },
        update: { qtyRequired: r.qty },
        create: { menuItemId: created.id, rawMaterialId: rmId, qtyRequired: r.qty },
      });
    }
  }
  } // end if (!staffOnly)

  // 6. Sample Employees across branches
  const empSeed = [
    { empCode: "EMP-101", branchId: branchMap["TAGAMO5"], name: "شيف حسن الجزار", phone: "01011223344", jobTitle: "شيف بحري رئيسي", baseSalary: 11000, shiftType: "مسائي" },
    { empCode: "EMP-102", branchId: branchMap["TAGAMO5"], name: "عمر صلاح", phone: "01022334455", jobTitle: "كابتن صالة (ويتر)", baseSalary: 6000, shiftType: "مسائي" },
    { empCode: "EMP-103", branchId: branchMap["SHERATON"], name: "شيف مصطفى البحيري", phone: "01133445566", jobTitle: "شيف مقليات وطواجن", baseSalary: 9500, shiftType: "صباحي" },
    { empCode: "EMP-104", branchId: branchMap["NASR_CITY"], name: "يوسف طارق", phone: "01244556677", jobTitle: "كاشير أول", baseSalary: 6500, shiftType: "مسائي" },
    { empCode: "EMP-105", branchId: branchMap["SHERATON"], name: "زياد إسلام", phone: "01055667788", jobTitle: "كاشير أول", baseSalary: 6500, shiftType: "مسائي" },
    { empCode: "EMP-106", branchId: branchMap["NASR_CITY"], name: "شيف طارق السكندري", phone: "01166778899", jobTitle: "شيف طواجن", baseSalary: 9800, shiftType: "صباحي" },
    { empCode: "EMP-107", branchId: branchMap["MARINA5"], name: "كابتن محمد الساحلي", phone: "01277889900", jobTitle: "كابتن صالة", baseSalary: 7200, shiftType: "مسائي" },
    { empCode: "EMP-108", branchId: branchMap["MARINA5"], name: "شيف إبراهيم الشامي", phone: "01588990011", jobTitle: "شيف سي فود", baseSalary: 10500, shiftType: "مسائي" },
  ];

  for (const e of empSeed) {
    await prisma.employee.upsert({
      where: { empCode: e.empCode },
      update: {},
      create: { ...e },
    });
  }

  // 7. Sample Customer Reviews (Dine-in & Delivery)
  const existingRevs = await prisma.review.count();
  if (existingRevs === 0) {
    await prisma.review.createMany({
      data: [
        { branchId: branchMap["TAGAMO5"], orderType: "DINE_IN", customerName: "كريم محمد", rating: 5, foodRating: 5, serviceRating: 5, comment: "تورتة الفورسيزون وصوص الدايناميت حكاية، وطلب الترابيزة بالـ QR كان سريع جداً!" },
        { branchId: branchMap["NASR_CITY"], orderType: "DELIVERY", customerName: "سلمى خالد", rating: 5, foodRating: 5, serviceRating: 5, comment: "الأوردر وصل سخن في 30 دقيقة والطواجن مليانة جمبري." },
        { branchId: branchMap["SHERATON"], orderType: "DINE_IN", customerName: "أحمد شريف", rating: 5, foodRating: 5, serviceRating: 4, comment: "أحلى ملوخية بالجمبري وصينية شرمب زون في مصر بجد." },
      ],
    });
  }

  // 8. Verified Delivery Customers (CRM Base)
  const demoPwdHash = crypto.createHash("sha256").update("sz_salt_123456").digest("hex");
  const customersSeed = [
    {
      name: "أحمد محمود الشناوي",
      phone: "01099112233",
      email: "ahmed.shenawy@shrimpzone.demo",
      passwordHash: demoPwdHash,
      defaultAddress: "التجمع الخامس - كمبوند قطامية هايتس - فيلا 18",
      defaultBranchId: branchMap["TAGAMO5"],
      isVerified: true,
      verifyChannel: "EMAIL",
      notes: "عميل VIP دائم — يفضل صوص الدايناميت إكسترا",
    },
    {
      name: "سلمى خالد عبد الرحمن",
      phone: "01122334455",
      email: "salma.khaled@shrimpzone.demo",
      passwordHash: demoPwdHash,
      defaultAddress: "مدينة نصر - 42 شارع مكرم عبيد - الدور الخامس",
      defaultBranchId: branchMap["NASR_CITY"],
      isVerified: true,
      verifyChannel: "PHONE_OTP",
      notes: "عميل دليفري أسبوعي",
    },
    {
      name: "مريم وائل حسان",
      phone: "01288776655",
      email: "mariam.wael@shrimpzone.demo",
      passwordHash: demoPwdHash,
      defaultAddress: "شيراتون المطار - مربع 1158 - شقة 4",
      defaultBranchId: branchMap["SHERATON"],
      isVerified: true,
      verifyChannel: "EMAIL",
      notes: null,
    },
  ];

  for (const c of customersSeed) {
    await prisma.customer.upsert({
      where: { phone: c.phone },
      update: { isVerified: true, verifyChannel: c.verifyChannel, defaultAddress: c.defaultAddress, defaultBranchId: c.defaultBranchId },
      create: c,
    });
  }

  console.log(`Shrimp Zone Seed Completed Successfully! Users: ${usersSeed.length}, Employees: ${empSeed.length}, StaffOnly: ${staffOnly}`);
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

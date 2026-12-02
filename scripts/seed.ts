import "dotenv/config";
import { prisma } from "../lib/prisma";

async function main() {
  console.log("Seeding Shrimp Zone Multi-Branch Enterprise Database...");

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
      systemLocked: false,
    },
  });

  // 2. Four Real Branches + 12 Tables Each
  const branchSpecs = [
    {
      code: "TAGAMO5",
      nameAr: "فرع التجمع الخامس",
      nameEn: "New Cairo (5th Settlement)",
      address: "محور محمد نجيب، ميدان أحمد عرابي، القاهرة الجديدة",
      phone: "15911",
      hoursText: "يومياً 2:00 مساءً – 2:00 صباحاً",
      deliveryFee: 40,
    },
    {
      code: "SHERATON",
      nameAr: "فرع شيراتون",
      nameEn: "Sheraton Branch",
      address: "شارع المشير أحمد إسماعيل — عمارات صقر قريش ومول سكاي لاين، النزهة",
      phone: "15911",
      hoursText: "يومياً 12:00 ظهراً – 2:00 صباحاً",
      deliveryFee: 35,
    },
    {
      code: "NASR_CITY",
      nameAr: "فرع مدينة نصر",
      nameEn: "Nasr City Branch",
      address: "19 شارع عباس العقاد، أمام الحديقة الدولية، مدينة نصر",
      phone: "15911",
      hoursText: "يومياً 12:00 ظهراً – 2:00 صباحاً",
      deliveryFee: 35,
    },
    {
      code: "MARINA5",
      nameAr: "فرع مارينا العلمين",
      nameEn: "Marina 5 North Coast",
      address: "مارينا 5، لسان الوزراء، أمام فندق روتانا، الساحل الشمالي",
      phone: "15911",
      hoursText: "يومياً 2:00 مساءً – 4:00 صباحاً",
      deliveryFee: 50,
    },
  ];

  const branchMap: Record<string, string> = {};
  for (const b of branchSpecs) {
    const rec = await prisma.branch.upsert({
      where: { code: b.code },
      update: { ...b },
      create: { ...b },
    });
    branchMap[b.code] = rec.id;

    const existingTables = await prisma.diningTable.count({ where: { branchId: rec.id } });
    if (existingTables === 0) {
      const tbls = [
        ...Array.from({ length: 10 }, (_, idx) => ({
          branchId: rec.id,
          tableNumber: String(idx + 1),
          zone: "الصالة الرئيسية",
          capacity: 4,
          status: "AVAILABLE",
        })),
        { branchId: rec.id, tableNumber: "VIP-1", zone: "ركن العائلات VIP", capacity: 8, status: "AVAILABLE" },
        { branchId: rec.id, tableNumber: "VIP-2", zone: "ركن العائلات VIP", capacity: 8, status: "AVAILABLE" },
      ];
      await prisma.diningTable.createMany({ data: tbls });
    }
  }

  // 3. Staff Users (Single-word usernames, Maestro immune & hidden, multiple cashiers/waiters/managers)
  const usersSeed = [
    { name: "م / حمزة عباس (المايسترو)", username: "maestro", passwordHash: "123456789", pin: "157230", role: "OWNER", branchId: null },
    { name: "المدير العام لشرمب زون", username: "gm", passwordHash: "Sz@9140", pin: "604812", role: "GENERAL_MANAGER", branchId: null },
    { name: "مدير فرع التجمع الخامس", username: "tagamo5", passwordHash: "Sz@3281", pin: "518290", role: "BRANCH_MANAGER", branchId: branchMap["TAGAMO5"] },
    { name: "مدير فرع شيراتون", username: "sheraton", passwordHash: "Sz@4719", pin: "749201", role: "BRANCH_MANAGER", branchId: branchMap["SHERATON"] },
    { name: "مدير فرع مدينة نصر", username: "nasr", passwordHash: "Sz@5920", pin: "820415", role: "BRANCH_MANAGER", branchId: branchMap["NASR_CITY"] },
    { name: "مدير فرع مارينا", username: "marina", passwordHash: "Sz@6482", pin: "931526", role: "BRANCH_MANAGER", branchId: branchMap["MARINA5"] },
    { name: "محاسب فرع التجمع", username: "accountant", passwordHash: "Sz@2840", pin: "319482", role: "ACCOUNTANT", branchId: branchMap["TAGAMO5"] },
    { name: "كاشير 1 - التجمع", username: "cashier1", passwordHash: "Sz@7310", pin: "481920", role: "CASHIER", branchId: branchMap["TAGAMO5"] },
    { name: "كاشير 2 - التجمع", username: "cashier2", passwordHash: "Sz@8641", pin: "592031", role: "CASHIER", branchId: branchMap["TAGAMO5"] },
    { name: "كابتن صالة (ويتر)", username: "waiter1", passwordHash: "Sz@1950", pin: "192837", role: "WAITER", branchId: branchMap["TAGAMO5"] },
    { name: "شيف مطبخ التجمع", username: "chef1", passwordHash: "Sz@4029", pin: "654321", role: "KDS", branchId: branchMap["TAGAMO5"] },
  ];

  for (const u of usersSeed) {
    await prisma.user.upsert({
      where: { username: u.username },
      update: { name: u.name, passwordHash: u.passwordHash, pin: u.pin, role: u.role, branchId: u.branchId, isActive: true },
      create: { ...u, isActive: true },
    });
  }

  // 4. Raw Materials & Independent Branch Stocks
  const rawSeed = [
    { code: "RM-101", nameAr: "جمبري جامبو طازج", unit: "KG", costPerUnit: 390, initStock: 65, minAlert: 15 },
    { code: "RM-102", nameAr: "جمبري مقشر مقرمش", unit: "KG", costPerUnit: 340, initStock: 50, minAlert: 12 },
    { code: "RM-103", nameAr: "سبيط وكاليماري حلقات", unit: "KG", costPerUnit: 320, initStock: 40, minAlert: 10 },
    { code: "RM-104", nameAr: "فيليه قشر بياض طازج", unit: "KG", costPerUnit: 260, initStock: 45, minAlert: 10 },
    { code: "RM-105", nameAr: "كابوريا وبلح بحر", unit: "KG", costPerUnit: 180, initStock: 38, minAlert: 10 },
    { code: "RM-106", nameAr: "أرز صيادية وبهارات", unit: "KG", costPerUnit: 42, initStock: 80, minAlert: 20 },
    { code: "RM-107", nameAr: "مكرونة بنا إيطالي", unit: "KG", costPerUnit: 45, initStock: 45, minAlert: 10 },
    { code: "RM-108", nameAr: "صوص ديناميت وكريمة طهي", unit: "LITER", costPerUnit: 120, initStock: 35, minAlert: 8 },
    { code: "RM-109", nameAr: "عيش ساندوتشات طازج", unit: "PIECE", costPerUnit: 6, initStock: 180, minAlert: 40 },
    { code: "RM-110", nameAr: "جرادل وعلب تغليف شرمب زون", unit: "PIECE", costPerUnit: 12, initStock: 250, minAlert: 50 },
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

  // 5. Unified Menu & BOM Recipes
  const menuSeed = [
    {
      code: "SZ-101",
      nameAr: "جردل شرمب زون المميز (Seafood Bucket)",
      category: "BUCKETS",
      price: 590,
      description: "جمبري جامبو + كابوريا + كاليماري + ذرة حلوة بصوص كاجون والزبدة",
      imageUrl: "/images/menu/bucket.jpg",
      isPopular: true,
      recipes: [
        { code: "RM-101", qty: 0.45 },
        { code: "RM-103", qty: 0.25 },
        { code: "RM-105", qty: 0.35 },
        { code: "RM-108", qty: 0.2 },
        { code: "RM-110", qty: 1 },
      ],
    },
    {
      code: "SZ-102",
      nameAr: "صينية شرمب زون العائلية (Shrimp Code)",
      category: "TRAYS",
      price: 780,
      description: "جمبري مشوي ومقلي + فيليه كرسبي + كاليماري + 2 أرز صيادية + سلطات",
      imageUrl: "/images/menu/tray.jpg",
      isPopular: true,
      recipes: [
        { code: "RM-101", qty: 0.5 },
        { code: "RM-104", qty: 0.3 },
        { code: "RM-103", qty: 0.25 },
        { code: "RM-106", qty: 0.4 },
      ],
    },
    {
      code: "SZ-103",
      nameAr: "طاجن القنبلة بالبطارخ والجمبري",
      category: "TAGINES",
      price: 550,
      description: "جمبري مقشر مع سبيط وفيليه وبطارخ بالكريمة والموتزاريلا في الفرن",
      imageUrl: "/images/menu/tagine.jpg",
      isPopular: true,
      recipes: [
        { code: "RM-102", qty: 0.35 },
        { code: "RM-103", qty: 0.2 },
        { code: "RM-108", qty: 0.25 },
      ],
    },
    {
      code: "SZ-104",
      nameAr: "طاجن الكافيار والسي فود بالكريمة",
      category: "TAGINES",
      price: 850,
      description: "تشكيلة فاخرة من الجمبري والسي فود مغطاة بالكريمة والكافيار",
      imageUrl: "/images/menu/tagine.jpg",
      isPopular: false,
      recipes: [
        { code: "RM-102", qty: 0.45 },
        { code: "RM-104", qty: 0.25 },
        { code: "RM-108", qty: 0.3 },
      ],
    },
    {
      code: "SZ-105",
      nameAr: "ساندوتش دايناميت شرمب",
      category: "SANDWICHES",
      price: 185,
      description: "جمبري مقرمش غرقان في صوص الدايناميت الحار بالعيش الطازج",
      imageUrl: "/images/menu/sandwich.jpg",
      isPopular: true,
      recipes: [
        { code: "RM-102", qty: 0.18 },
        { code: "RM-108", qty: 0.08 },
        { code: "RM-109", qty: 1 },
      ],
    },
    {
      code: "SZ-106",
      nameAr: "ساندوتش سبيط مقرمش بالصوص التارتار",
      category: "SANDWICHES",
      price: 195,
      description: "حلقات سبيط مقرمشة مع صوص التارتار الشهي",
      imageUrl: "/images/menu/sandwich.jpg",
      isPopular: false,
      recipes: [
        { code: "RM-103", qty: 0.2 },
        { code: "RM-109", qty: 1 },
      ],
    },
    {
      code: "SZ-107",
      nameAr: "باستا شرمب ألفريدو بالكريمة",
      category: "PASTA_RICE",
      price: 425,
      description: "مكرونة بنا بالوايت صوص والجمبري الطازج والجبنة الذائبة",
      imageUrl: "/images/menu/pasta.jpg",
      isPopular: true,
      recipes: [
        { code: "RM-102", qty: 0.22 },
        { code: "RM-107", qty: 0.25 },
        { code: "RM-108", qty: 0.2 },
      ],
    },
    {
      code: "SZ-108",
      nameAr: "أرز شرمب زون بالجمبري والدايناميت",
      category: "PASTA_RICE",
      price: 280,
      description: "أرز صيادية مبهر مع قطع جمبري مقرمشة وصوص الدايناميت",
      imageUrl: "/images/menu/pasta.jpg",
      isPopular: false,
      recipes: [
        { code: "RM-102", qty: 0.2 },
        { code: "RM-106", qty: 0.3 },
        { code: "RM-108", qty: 0.08 },
      ],
    },
    {
      code: "SZ-109",
      nameAr: "ملوخية بالجمبري والطشة الملكي",
      category: "SOUPS_SALADS",
      price: 295,
      description: "ملوخية مصرية خضراء محضرة بالجمبري الطازج والطشة",
      imageUrl: "/images/menu/molokhia.jpg",
      isPopular: true,
      recipes: [
        { code: "RM-102", qty: 0.25 },
      ],
    },
    {
      code: "SZ-110",
      nameAr: "شوربة سي فود بالكريمة والمخلي",
      category: "SOUPS_SALADS",
      price: 220,
      description: "جمبري وكاليماري وفيليه وكابوريا في مرق السي فود الغني بالكريمة",
      imageUrl: "/images/menu/molokhia.jpg",
      isPopular: false,
      recipes: [
        { code: "RM-102", qty: 0.12 },
        { code: "RM-103", qty: 0.1 },
        { code: "RM-108", qty: 0.15 },
      ],
    },
    {
      code: "SZ-111",
      nameAr: "موهيتو ليمون ونعناع بارد",
      category: "DRINKS",
      price: 65,
      description: "مشروب منعش بالليمون والنعناع الطازج والثلج",
      imageUrl: "/images/menu/drinks.jpg",
      isPopular: false,
      recipes: [],
    },
    {
      code: "SZ-112",
      nameAr: "مشروب غازي بارد",
      category: "DRINKS",
      price: 35,
      description: "كانز مثلج يُقدم مع وجبتك",
      imageUrl: "/images/menu/drinks.jpg",
      isPopular: false,
      recipes: [],
    },
  ];

  for (let i = 0; i < menuSeed.length; i++) {
    const ms = menuSeed[i];
    const created = await prisma.menuItem.upsert({
      where: { code: ms.code },
      update: { nameAr: ms.nameAr, category: ms.category, price: ms.price, description: ms.description, imageUrl: ms.imageUrl, isPopular: ms.isPopular, sortOrder: i + 1 },
      create: { code: ms.code, nameAr: ms.nameAr, category: ms.category, price: ms.price, description: ms.description, imageUrl: ms.imageUrl, isPopular: ms.isPopular, sortOrder: i + 1 },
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

  // 6. Sample Employees across branches
  const empSeed = [
    { empCode: "EMP-101", branchId: branchMap["TAGAMO5"], name: "شيف حسن الجزار", phone: "01011223344", jobTitle: "شيف بحري رئيسي", baseSalary: 11000, shiftType: "مسائي" },
    { empCode: "EMP-102", branchId: branchMap["TAGAMO5"], name: "عمر صلاح", phone: "01022334455", jobTitle: "كابتن صالة (ويتر)", baseSalary: 6000, shiftType: "مسائي" },
    { empCode: "EMP-103", branchId: branchMap["SHERATON"], name: "شيف مصطفى البحيري", phone: "01133445566", jobTitle: "شيف مقليات وطواجن", baseSalary: 9500, shiftType: "صباحي" },
    { empCode: "EMP-104", branchId: branchMap["NASR_CITY"], name: "يوسف طارق", phone: "01244556677", jobTitle: "كاشير أول", baseSalary: 6500, shiftType: "مسائي" },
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
        { branchId: branchMap["TAGAMO5"], orderType: "DINE_IN", customerName: "كريم محمد", rating: 5, foodRating: 5, serviceRating: 5, comment: "جردل السي فود وصوص الدايناميت حكاية، وطلب الترابيزة بالـ QR كان سريع جداً!" },
        { branchId: branchMap["NASR_CITY"], orderType: "DELIVERY", customerName: "سلمى خالد", rating: 5, foodRating: 5, serviceRating: 5, comment: "الأوردر وصل سخن في 30 دقيقة والطواجن مليانة جمبري." },
        { branchId: branchMap["SHERATON"], orderType: "DINE_IN", customerName: "أحمد شريف", rating: 5, foodRating: 5, serviceRating: 4, comment: "أحلى ملوخية بالجمبري وصينية شرمب كود في مصر بجد." },
      ],
    });
  }

  console.log("Shrimp Zone Seed Completed Successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

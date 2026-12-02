import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const branches = await prisma.branch.findMany({
      include: {
        tables: { orderBy: { tableNumber: "asc" } },
        _count: { select: { orders: true, employees: true } },
      },
      orderBy: { createdAt: "asc" },
    });

    const settings = await prisma.brandSettings.findUnique({ where: { id: "default" } });

    return NextResponse.json({ success: true, branches, settings });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { code, nameAr, nameEn, address, phone, hoursText, deliveryFee } = await req.json();
    if (!code || !nameAr || !address) {
      return NextResponse.json({ success: false, error: "كود الفرع والاسم والعنوان مطلوبان" }, { status: 400 });
    }

    const branch = await prisma.branch.create({
      data: {
        code: code.trim().toUpperCase(),
        nameAr: nameAr.trim(),
        nameEn: nameEn?.trim() || code.trim().toUpperCase(),
        address: address.trim(),
        phone: phone || "15911",
        hoursText: hoursText || "12:00 ظهراً – 2:00 صباحاً",
        deliveryFee: Number(deliveryFee || 35),
      },
    });

    // Auto-provision 10 dining tables for new branch
    const tablesData = Array.from({ length: 10 }, (_, idx) => ({
      branchId: branch.id,
      tableNumber: String(idx + 1),
      zone: idx >= 8 ? "VIP" : "الصالة الرئيسية",
      capacity: idx >= 8 ? 6 : 4,
      status: "AVAILABLE",
    }));
    await prisma.diningTable.createMany({ data: tablesData });

    // Auto-provision branch stocks for all existing raw materials
    const materials = await prisma.rawMaterial.findMany();
    if (materials.length > 0) {
      await prisma.branchStock.createMany({
        data: materials.map((m) => ({
          branchId: branch.id,
          rawMaterialId: m.id,
          currentStock: 0,
          minStockAlert: 10,
        })),
      });
    }

    return NextResponse.json({ success: true, branch });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

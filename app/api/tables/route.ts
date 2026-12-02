import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const branchId = searchParams.get("branchId");
    const tableNumber = searchParams.get("tableNumber");

    if (branchId && tableNumber) {
      const table = await prisma.diningTable.findFirst({
        where: { branchId, tableNumber: tableNumber.trim() },
      });

      let activeOrder = null;
      if (table?.activeOrderId) {
        activeOrder = await prisma.order.findUnique({
          where: { id: table.activeOrderId },
          include: { items: true, branch: true },
        });
      }

      return NextResponse.json({ success: true, table, activeOrder });
    }

    const where = branchId && branchId !== "ALL" ? { branchId } : {};
    const tables = await prisma.diningTable.findMany({
      where,
      include: { branch: { select: { nameAr: true, code: true } } },
      orderBy: [{ branchId: "asc" }, { tableNumber: "asc" }],
    });

    return NextResponse.json({ success: true, tables });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { branchId, tableNumber, zone, capacity } = await req.json();
    if (!branchId || !tableNumber) {
      return NextResponse.json({ success: false, error: "الفرع ورقم الترابيزة مطلوبان" }, { status: 400 });
    }
    const table = await prisma.diningTable.create({
      data: {
        branchId,
        tableNumber: tableNumber.trim(),
        zone: zone || "الصالة الرئيسية",
        capacity: parseInt(capacity) || 4,
      },
    });
    return NextResponse.json({ success: true, table });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const branchId = searchParams.get("branchId");

    const where: any = {};
    if (branchId && branchId !== "ALL") where.branchId = branchId;

    const stocks = await prisma.branchStock.findMany({
      where,
      include: {
        branch: { select: { id: true, nameAr: true, code: true } },
        rawMaterial: true,
      },
      orderBy: { rawMaterial: { nameAr: "asc" } },
    });

    const movements = await prisma.stockMovement.findMany({
      where,
      include: {
        branch: { select: { nameAr: true } },
        rawMaterial: { select: { nameAr: true, unit: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 60,
    });

    const lowStockAlerts = stocks.filter((s) => s.currentStock <= s.minStockAlert);
    const rawMaterials = await prisma.rawMaterial.findMany({ orderBy: { nameAr: "asc" } });

    return NextResponse.json({
      success: true,
      stocks,
      lowStockAlerts,
      movements,
      rawMaterials,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      action, // RESTOCK | ADJUSTMENT | CREATE_MATERIAL
      branchId,
      rawMaterialId,
      quantity,
      unitCost,
      minStockAlert,
      supplierName,
      invoiceNumber,
      recordedBy,
      notes,
      recordExpense,
      // CREATE_MATERIAL fields
      nameAr,
      unit,
      costPerUnit,
    } = body;

    if (action === "CREATE_MATERIAL") {
      if (!nameAr) return NextResponse.json({ success: false, error: "اسم الخامة مطلوب" }, { status: 400 });
      const count = await prisma.rawMaterial.count();
      const mat = await prisma.rawMaterial.create({
        data: {
          code: `RM-${101 + count}`,
          nameAr: nameAr.trim(),
          unit: unit || "KG",
          costPerUnit: parseFloat(costPerUnit || "0"),
        },
      });
      const branches = await prisma.branch.findMany();
      if (branches.length > 0) {
        await prisma.branchStock.createMany({
          data: branches.map((b) => ({
            branchId: b.id,
            rawMaterialId: mat.id,
            currentStock: 0,
            minStockAlert: parseFloat(minStockAlert || "10"),
          })),
        });
      }
      return NextResponse.json({ success: true, material: mat });
    }

    if (!branchId || !rawMaterialId || quantity === undefined) {
      return NextResponse.json({ success: false, error: "الفرع والخامة والكمية مطلوبون" }, { status: 400 });
    }

    const qty = parseFloat(quantity);
    const mat = await prisma.rawMaterial.findUnique({ where: { id: rawMaterialId } });
    if (!mat) return NextResponse.json({ success: false, error: "الخامة غير موجودة" }, { status: 404 });

    const cost = unitCost !== undefined && unitCost !== "" ? parseFloat(unitCost) : mat.costPerUnit;
    const isInbound = action !== "WASTE" && qty > 0;
    const deltaQty = action === "WASTE" ? -Math.abs(qty) : qty;

    const updatedStock = await prisma.branchStock.upsert({
      where: { branchId_rawMaterialId: { branchId, rawMaterialId } },
      update: {
        currentStock: { increment: deltaQty },
        ...(minStockAlert !== undefined && { minStockAlert: parseFloat(minStockAlert) }),
        ...(isInbound && { lastRestockedAt: new Date() }),
      },
      create: {
        branchId,
        rawMaterialId,
        currentStock: deltaQty,
        minStockAlert: minStockAlert !== undefined ? parseFloat(minStockAlert) : 10,
        lastRestockedAt: isInbound ? new Date() : null,
      },
    });

    const totalCost = Math.round(Math.abs(deltaQty) * cost * 100) / 100;

    await prisma.stockMovement.create({
      data: {
        branchId,
        rawMaterialId,
        type: action === "WASTE" ? "WASTE" : action === "ADJUSTMENT" ? "ADJUSTMENT" : "INBOUND",
        quantity: deltaQty,
        unitCost: cost,
        totalCost,
        supplierName: supplierName || null,
        invoiceNumber: invoiceNumber || null,
        recordedBy: recordedBy || "أمين المخزن",
        notes: notes || null,
      },
    });

    if (recordExpense && isInbound && totalCost > 0) {
      await prisma.expense.create({
        data: {
          branchId,
          title: `توريد خامات: ${mat.nameAr} (${deltaQty} ${mat.unit})`,
          category: "RAW_MATERIALS",
          amount: totalCost,
          recordedBy: recordedBy || "أمين المخزن",
          notes: invoiceNumber ? `فاتورة ${invoiceNumber} — ${supplierName || ""}` : supplierName || null,
        },
      });
    }

    return NextResponse.json({ success: true, stock: updatedStock });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

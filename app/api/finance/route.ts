import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const branchId = searchParams.get("branchId");

    const where: any = {};
    if (branchId && branchId !== "ALL") where.branchId = branchId;

    const [orders, expenses, shifts, branches] = await Promise.all([
      prisma.order.findMany({
        where: { ...where, status: { not: "CANCELLED" } },
        select: {
          id: true,
          branchId: true,
          orderType: true,
          paymentMethod: true,
          paymentStatus: true,
          finalAmount: true,
          deliveryFee: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 400,
      }),
      prisma.expense.findMany({
        where,
        include: { branch: { select: { nameAr: true } } },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.shift.findMany({
        where,
        include: { branch: { select: { nameAr: true } } },
        orderBy: { openedAt: "desc" },
        take: 40,
      }),
      prisma.branch.findMany({ orderBy: { createdAt: "asc" } }),
    ]);

    let totalRevenue = 0;
    let dineInRevenue = 0;
    let takeawayRevenue = 0;
    let deliveryRevenue = 0;

    for (const o of orders) {
      totalRevenue += o.finalAmount;
      if (o.orderType === "DINE_IN") dineInRevenue += o.finalAmount;
      else if (o.orderType === "TAKEAWAY") takeawayRevenue += o.finalAmount;
      else if (o.orderType === "DELIVERY") deliveryRevenue += o.finalAmount;
    }

    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const netProfit = totalRevenue - totalExpenses;

    const branchBreakdown = branches.map((b) => {
      const bOrders = orders.filter((o) => o.branchId === b.id);
      const bExp = expenses.filter((e) => e.branchId === b.id).reduce((s, e) => s + e.amount, 0);
      const bRev = bOrders.reduce((s, o) => s + o.finalAmount, 0);
      return {
        branchId: b.id,
        branchName: b.nameAr,
        code: b.code,
        ordersCount: bOrders.length,
        revenue: Math.round(bRev * 100) / 100,
        expenses: Math.round(bExp * 100) / 100,
        netProfit: Math.round((bRev - bExp) * 100) / 100,
      };
    });

    return NextResponse.json({
      success: true,
      summary: {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        dineInRevenue: Math.round(dineInRevenue * 100) / 100,
        takeawayRevenue: Math.round(takeawayRevenue * 100) / 100,
        deliveryRevenue: Math.round(deliveryRevenue * 100) / 100,
        totalExpenses: Math.round(totalExpenses * 100) / 100,
        netProfit: Math.round(netProfit * 100) / 100,
        ordersCount: orders.length,
      },
      branchBreakdown,
      expenses,
      shifts,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === "ADD_EXPENSE") {
      const { branchId, title, category, amount, recordedBy, notes } = body;
      if (!branchId || !title || !amount) {
        return NextResponse.json({ success: false, error: "الفرع والبيان والمبلغ مطلوبون" }, { status: 400 });
      }
      const expense = await prisma.expense.create({
        data: {
          branchId,
          title: title.trim(),
          category: category || "SUPPLIES",
          amount: parseFloat(amount),
          recordedBy: recordedBy || "المحاسب",
          notes: notes || null,
        },
      });
      return NextResponse.json({ success: true, expense });
    }

    if (action === "OPEN_SHIFT") {
      const { branchId, cashierName, cashierUser, shiftName, openingFloat } = body;
      const shift = await prisma.shift.create({
        data: {
          branchId,
          cashierName: cashierName || "الكاشير",
          cashierUser: cashierUser || "cashier",
          shiftName: shiftName || "وردية كاشير",
          openingFloat: parseFloat(openingFloat || "0"),
          status: "OPEN",
        },
      });
      return NextResponse.json({ success: true, shift });
    }

    if (action === "CLOSE_SHIFT") {
      const { shiftId, actualCash } = body;
      const shift = await prisma.shift.findUnique({ where: { id: shiftId } });
      if (!shift) return NextResponse.json({ success: false, error: "الوردية غير موجودة" }, { status: 404 });

      const paidOrders = await prisma.order.findMany({
        where: {
          branchId: shift.branchId,
          paymentStatus: "PAID",
          createdAt: { gte: shift.openedAt },
        },
      });

      const cashTotal = paidOrders.filter((o) => o.paymentMethod === "CASH").reduce((s, o) => s + o.finalAmount, 0);
      const cardTotal = paidOrders.filter((o) => o.paymentMethod === "CARD").reduce((s, o) => s + o.finalAmount, 0);
      const walletTotal = paidOrders
        .filter((o) => o.paymentMethod === "INSTAPAY" || o.paymentMethod === "VODAFONE_CASH")
        .reduce((s, o) => s + o.finalAmount, 0);

      const expectedCash = shift.openingFloat + cashTotal;
      const actual = parseFloat(actualCash || String(expectedCash));

      const updated = await prisma.shift.update({
        where: { id: shiftId },
        data: {
          cashTotal,
          cardTotal,
          walletTotal,
          expectedCash,
          actualCash: actual,
          difference: actual - expectedCash,
          status: "CLOSED",
          closedAt: new Date(),
        },
      });
      return NextResponse.json({ success: true, shift: updated });
    }

    return NextResponse.json({ success: false, error: "إجراء غير معروف" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

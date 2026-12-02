import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q")?.trim() || "";
    const verified = req.nextUrl.searchParams.get("verified") || "ALL";

    const where: any = {};
    if (verified === "VERIFIED") where.isVerified = true;
    if (verified === "UNVERIFIED") where.isVerified = false;
    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { phone: { contains: q } },
        { email: { contains: q, mode: "insensitive" } },
        { defaultAddress: { contains: q, mode: "insensitive" } },
      ];
    }

    const [customers, branches] = await Promise.all([
      prisma.customer.findMany({
        where,
        include: {
          orders: {
            select: { id: true, orderNumber: true, finalAmount: true, status: true, createdAt: true, branchId: true },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: [{ isVerified: "desc" }, { lastOrderAt: "desc" }, { createdAt: "desc" }],
      }),
      prisma.branch.findMany({ select: { id: true, nameAr: true } }),
    ]);

    const branchMap = Object.fromEntries(branches.map((b) => [b.id, b.nameAr]));

    const enriched = customers.map((c) => {
      const validOrders = c.orders.filter((o) => o.status !== "CANCELLED");
      const totalSpent = validOrders.reduce((sum, o) => sum + (o.finalAmount || 0), 0);
      return {
        id: c.id,
        name: c.name,
        phone: c.phone,
        email: c.email,
        defaultAddress: c.defaultAddress,
        defaultBranchName: c.defaultBranchId ? branchMap[c.defaultBranchId] || "-" : "-",
        isVerified: c.isVerified,
        verifyChannel: c.verifyChannel,
        notes: c.notes,
        ordersCount: validOrders.length,
        totalSpent,
        lastOrderAt: c.lastOrderAt,
        recentOrders: c.orders.slice(0, 5),
        createdAt: c.createdAt,
      };
    });

    const summary = {
      total: enriched.length,
      verifiedCount: enriched.filter((c) => c.isVerified).length,
      unverifiedCount: enriched.filter((c) => !c.isVerified).length,
      totalDeliveryRevenue: enriched.reduce((s, c) => s + c.totalSpent, 0),
    };

    return NextResponse.json({ success: true, customers: enriched, summary });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, isVerified, notes } = body;
    if (!id) return NextResponse.json({ success: false, error: "معرف العميل مطلوب" }, { status: 400 });

    const data: any = {};
    if (typeof isVerified === "boolean") {
      data.isVerified = isVerified;
      if (isVerified) {
        data.otpCode = null;
        data.otpExpiresAt = null;
      }
    }
    if (typeof notes === "string") data.notes = notes;

    const updated = await prisma.customer.update({ where: { id }, data });
    return NextResponse.json({ success: true, customer: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

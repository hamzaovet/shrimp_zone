import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const branchId = searchParams.get("branchId");
    const where = branchId && branchId !== "ALL" ? { branchId } : {};

    const reviews = await prisma.review.findMany({
      where,
      include: { branch: { select: { nameAr: true } } },
      orderBy: { createdAt: "desc" },
      take: 60,
    });

    const avgRating =
      reviews.length > 0
        ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
        : 5.0;

    return NextResponse.json({ success: true, reviews, avgRating });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { branchId, orderId, orderNumber, orderType, customerName, customerPhone, rating, foodRating, serviceRating, comment } =
      await req.json();

    if (!branchId || !customerName) {
      return NextResponse.json({ success: false, error: "الفرع والاسم مطلوبان لإرسال التقييم" }, { status: 400 });
    }

    const review = await prisma.review.create({
      data: {
        branchId,
        orderId: orderId || null,
        orderNumber: orderNumber || null,
        orderType: orderType || "DINE_IN",
        customerName: customerName.trim(),
        customerPhone: customerPhone || null,
        rating: Math.min(5, Math.max(1, parseInt(rating) || 5)),
        foodRating: Math.min(5, Math.max(1, parseInt(foodRating) || 5)),
        serviceRating: Math.min(5, Math.max(1, parseInt(serviceRating) || 5)),
        comment: comment?.trim() || null,
      },
    });

    return NextResponse.json({ success: true, review, message: "✅ شكراً لك! تم تسجيل تقييمك بنجاح" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { username, password, pin } = await req.json();

    if (!username || !password || !pin) {
      return NextResponse.json(
        { success: false, error: "برجاء إدخال اسم المستخدم وكلمة المرور ورمز الـ PIN" },
        { status: 400 }
      );
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanPin = pin.trim();

    const user = await prisma.user.findUnique({
      where: { username: cleanUsername },
      include: { branch: true },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: "اسم المستخدم أو كلمة المرور غير صحيحة" },
        { status: 401 }
      );
    }

    if (user.username !== "maestro") {
      const settings = await prisma.brandSettings.findUnique({ where: { id: "default" } });
      if (settings?.systemLocked) {
        return NextResponse.json(
          { success: false, error: "⚠️ المنظومة متوقفة مؤقتاً بقرار الإدارة العليا" },
          { status: 403 }
        );
      }
      if (!user.isActive) {
        return NextResponse.json(
          { success: false, error: "⚠️ هذا الحساب معطل حالياً من قِبل المايسترو المالك" },
          { status: 403 }
        );
      }
    }

    if (user.passwordHash !== password || user.pin !== cleanPin) {
      return NextResponse.json(
        { success: false, error: "بيانات الدخول أو رمز الـ PIN غير صحيحة" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
        branchId: user.branchId,
        branchName: user.branch?.nameAr || "جميع الفروع (الإدارة العليا)",
        branchCode: user.branch?.code || "ALL",
        phone: user.phone,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

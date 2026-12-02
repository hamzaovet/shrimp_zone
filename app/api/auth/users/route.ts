import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const requester = (searchParams.get("requester") || "").trim().toLowerCase();
    const branchId = searchParams.get("branchId");
    const isMaestro = requester === "maestro";

    const where: any = {};
    if (!isMaestro) where.username = { not: "maestro" };
    if (branchId && branchId !== "ALL") where.branchId = branchId;

    const users = await prisma.user.findMany({
      where,
      include: { branch: { select: { id: true, nameAr: true, code: true } } },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({
      success: true,
      users: users.map((u) => ({
        id: u.id,
        name: u.name,
        username: u.username,
        role: u.role,
        branchId: u.branchId,
        branch: u.branch,
        phone: u.phone,
        isActive: u.isActive,
        pin: isMaestro ? u.pin : "••••••",
      })),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { name, username, password, pin, role, branchId, phone } = await req.json();
    if (!name || !username || !password || !pin) {
      return NextResponse.json({ success: false, error: "جميع الحقول مطلوبة" }, { status: 400 });
    }

    const cleanUsername = username.trim().toLowerCase().replace(/\s+/g, "");
    if (cleanUsername === "maestro" || role === "OWNER") {
      return NextResponse.json({ success: false, error: "صلاحية محجوزة للمالك فقط" }, { status: 403 });
    }

    const exists = await prisma.user.findUnique({ where: { username: cleanUsername } });
    if (exists) {
      return NextResponse.json({ success: false, error: "اسم المستخدم مسجل بالفعل" }, { status: 400 });
    }

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        username: cleanUsername,
        passwordHash: password,
        pin: pin.trim(),
        role: role || "CASHIER",
        branchId: branchId || null,
        phone: phone || null,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, user });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, action, enableAll, isActive, password, pin, role, branchId, requesterRole, requesterUsername } = body;
    const isMaestro = requesterUsername === "maestro" || requesterRole === "OWNER";

    if (action === "TOGGLE_ALL_ACCOUNTS") {
      if (!isMaestro) {
        return NextResponse.json({ success: false, error: "صلاحية حصرية لحساب المايسترو فقط" }, { status: 403 });
      }
      await prisma.user.updateMany({
        where: { username: { not: "maestro" } },
        data: { isActive: Boolean(enableAll) },
      });
      return NextResponse.json({ success: true });
    }

    if (!id) return NextResponse.json({ success: false, error: "معرف المستخدم مطلوب" }, { status: 400 });
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target || (target.username === "maestro" && !isMaestro)) {
      return NextResponse.json({ success: false, error: "المستخدم غير موجود" }, { status: 404 });
    }

    if (isActive !== undefined && !isMaestro) {
      return NextResponse.json({ success: false, error: "تعطيل وتفعيل الحسابات حصري للمايسترو" }, { status: 403 });
    }
    if (target.username === "maestro" && isActive === false) {
      return NextResponse.json({ success: false, error: "حساب المايسترو محصن" }, { status: 403 });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(isActive !== undefined && { isActive }),
        ...(password && { passwordHash: password }),
        ...(pin && { pin: pin.trim() }),
        ...(role && { role }),
        ...(branchId !== undefined && { branchId: branchId || null }),
      },
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

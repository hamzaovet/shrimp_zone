import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    let settings = await prisma.brandSettings.findUnique({ where: { id: "default" } });
    if (!settings) {
      settings = await prisma.brandSettings.create({
        data: {
          id: "default",
          brandNameAr: "شرمب زون",
          brandNameEn: "Shrimp Zone",
          hotline: "15911",
          phone: "01008026075",
          facebookUrl: "https://www.facebook.com/shrimpzone1/",
          systemLocked: false,
        },
      });
    }
    return NextResponse.json({ success: true, settings });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { systemLocked, hotline, phone, facebookUrl, requesterUsername, requesterRole } = body;
    const isMaestro = requesterUsername === "maestro" || requesterRole === "OWNER";

    if (systemLocked !== undefined && !isMaestro) {
      return NextResponse.json({ success: false, error: "قفل المنظومة حصري لحساب المايسترو فقط" }, { status: 403 });
    }

    const updated = await prisma.brandSettings.update({
      where: { id: "default" },
      data: {
        ...(hotline !== undefined && { hotline }),
        ...(phone !== undefined && { phone }),
        ...(facebookUrl !== undefined && { facebookUrl }),
        ...(systemLocked !== undefined && isMaestro && { systemLocked: Boolean(systemLocked) }),
      },
    });
    return NextResponse.json({ success: true, settings: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

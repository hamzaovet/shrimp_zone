import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const branchId = searchParams.get("branchId");

    const where: any = { status: { not: "DONE" } };
    if (branchId && branchId !== "ALL") where.branchId = branchId;

    const tickets = await prisma.kdsTicket.findMany({
      where,
      include: {
        branch: { select: { id: true, nameAr: true } },
        order: {
          select: {
            id: true,
            orderNumber: true,
            dailyTicketNo: true,
            orderType: true,
            tableNumber: true,
            customerName: true,
            waiterName: true,
            notes: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ success: true, tickets });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { ticketId, status } = await req.json();
    if (!ticketId || !status) {
      return NextResponse.json({ success: false, error: "معرف التذكرة والحالة مطلوبان" }, { status: 400 });
    }

    const ticket = await prisma.kdsTicket.update({
      where: { id: ticketId },
      data: {
        status,
        ...(status === "DONE" && { completedAt: new Date() }),
      },
    });

    // Update parent order readiness cleanly
    if (status === "IN_PREPARATION") {
      await prisma.order.update({
        where: { id: ticket.orderId },
        data: { status: "PREPARING" },
      });
    } else if (status === "DONE") {
      const remaining = await prisma.kdsTicket.count({
        where: { orderId: ticket.orderId, status: { not: "DONE" } },
      });
      if (remaining === 0) {
        await prisma.order.update({
          where: { id: ticket.orderId },
          data: { status: "READY_TO_SERVE" },
        });
      }
    }

    return NextResponse.json({ success: true, ticket });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

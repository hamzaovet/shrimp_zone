import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

async function deductBranchRecipes(
  branchId: string,
  orderNumber: string,
  orderedItems: Array<{ menuItemId: string; quantity: number }>,
  actor: string
) {
  const menuIds = orderedItems.map((i) => i.menuItemId);
  const recipes = await prisma.recipeItem.findMany({
    where: { menuItemId: { in: menuIds } },
    include: { rawMaterial: true },
  });

  for (const item of orderedItems) {
    const itemRecipes = recipes.filter((r) => r.menuItemId === item.menuItemId);
    for (const r of itemRecipes) {
      const deductQty = Math.round(r.qtyRequired * item.quantity * 1000) / 1000;
      if (deductQty <= 0) continue;

      await prisma.branchStock.upsert({
        where: { branchId_rawMaterialId: { branchId, rawMaterialId: r.rawMaterialId } },
        update: { currentStock: { decrement: deductQty } },
        create: {
          branchId,
          rawMaterialId: r.rawMaterialId,
          currentStock: -deductQty,
          minStockAlert: 10,
        },
      });

      await prisma.stockMovement.create({
        data: {
          branchId,
          rawMaterialId: r.rawMaterialId,
          type: "CONSUMPTION",
          quantity: -deductQty,
          unitCost: r.rawMaterial.costPerUnit,
          totalCost: Math.round(deductQty * r.rawMaterial.costPerUnit * 100) / 100,
          orderNumber,
          recordedBy: actor,
          notes: `خصم ريسيبي تلقائي للطلب ${orderNumber}`,
        },
      });
    }
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const branchId = searchParams.get("branchId");
    const orderType = searchParams.get("orderType");
    const tableNumber = searchParams.get("tableNumber");
    const orderNumber = searchParams.get("orderNumber");
    const phone = searchParams.get("phone");
    const status = searchParams.get("status");

    const where: any = {};
    if (branchId && branchId !== "ALL") where.branchId = branchId;
    if (orderType && orderType !== "ALL") where.orderType = orderType;
    if (tableNumber) where.tableNumber = tableNumber.trim();
    if (orderNumber) where.orderNumber = orderNumber.trim();
    if (phone) where.customerPhone = phone.trim().replace(/\s+/g, "");
    if (status && status !== "ALL") where.status = status;

    const orders = await prisma.order.findMany({
      where,
      include: {
        branch: { select: { id: true, nameAr: true, code: true, phone: true } },
        items: true,
        kdsTickets: { orderBy: { createdAt: "desc" }, take: 3 },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ success: true, orders });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      branchId,
      orderType, // DINE_IN, TAKEAWAY, DELIVERY
      tableNumber,
      customerId,
      customerName,
      customerPhone,
      deliveryAddress,
      deliveryNotes,
      items,
      notes,
      waiterName,
      cashierName,
      paymentMethod,
      payImmediately,
      addedBy,
    } = body;

    if (!branchId || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: false, error: "الفرع والأصناف المطلوبة بيانات إلزامية" }, { status: 400 });
    }

    // Online customer delivery requires a verified customer account
    let verifiedCustomer: any = null;
    if (orderType === "DELIVERY" && addedBy === "DELIVERY_QR") {
      if (!customerId) {
        return NextResponse.json(
          { success: false, error: "يرجى تسجيل حسابك وتفعيله برمز التحقق (OTP / الإيميل) أولاً قبل تأكيد الدليفري" },
          { status: 401 }
        );
      }
      verifiedCustomer = await prisma.customer.findUnique({ where: { id: customerId } });
      if (!verifiedCustomer || !verifiedCustomer.isVerified) {
        return NextResponse.json(
          { success: false, error: "حسابك غير مفعل بعد — يرجى إدخال رمز التفعيل المرسل إليك" },
          { status: 403 }
        );
      }
    }

    const branch = await prisma.branch.findUnique({ where: { id: branchId } });
    if (!branch) return NextResponse.json({ success: false, error: "الفرع غير موجود" }, { status: 404 });

    const menuIds = items.map((i: any) => i.menuItemId);
    const dbMenus = await prisma.menuItem.findMany({ where: { id: { in: menuIds }, isAvailable: true } });
    const menuMap = new Map(dbMenus.map((m) => [m.id, m]));

    const lineItems: Array<{
      menuItemId: string;
      itemName: string;
      unitPrice: number;
      quantity: number;
      total: number;
      notes: string | null;
      addedBy: string;
    }> = [];
    let newItemsSubtotal = 0;

    for (const reqIt of items) {
      const m = menuMap.get(reqIt.menuItemId);
      if (!m) continue;
      const qty = Math.max(1, parseInt(reqIt.quantity) || 1);
      const lineTotal = m.price * qty;
      newItemsSubtotal += lineTotal;
      lineItems.push({
        menuItemId: m.id,
        itemName: m.nameAr,
        unitPrice: m.price,
        quantity: qty,
        total: lineTotal,
        notes: reqIt.notes || null,
        addedBy: addedBy || (orderType === "DINE_IN" ? "CUSTOMER_QR" : "CASHIER"),
      });
    }

    if (lineItems.length === 0) {
      return NextResponse.json({ success: false, error: "لم يتم العثور على أصناف متاحة" }, { status: 400 });
    }

    // DINE_IN: check if table already has an OPEN active order so customer/waiter can APPEND items seamlessly!
    let targetTable: any = null;
    if (orderType === "DINE_IN" && tableNumber) {
      targetTable = await prisma.diningTable.findFirst({
        where: { branchId, tableNumber: String(tableNumber).trim() },
      });

      if (!targetTable) {
        targetTable = await prisma.diningTable.create({
          data: {
            branchId,
            tableNumber: String(tableNumber).trim(),
            zone: "الصالة",
            capacity: 4,
            status: "AVAILABLE",
          },
        });
      }

      if (targetTable.activeOrderId) {
        const existingOrder = await prisma.order.findUnique({
          where: { id: targetTable.activeOrderId },
        });
        if (existingOrder && existingOrder.status !== "COMPLETED" && existingOrder.status !== "CANCELLED") {
          await prisma.orderItem.createMany({
            data: lineItems.map((li) => ({ ...li, orderId: existingOrder.id })),
          });

          const updatedOrder = await prisma.order.update({
            where: { id: existingOrder.id },
            data: {
              subtotal: { increment: newItemsSubtotal },
              finalAmount: { increment: newItemsSubtotal },
              status: existingOrder.status === "READY_TO_SERVE" ? "PREPARING" : existingOrder.status,
              notes: notes ? `${existingOrder.notes ? existingOrder.notes + " | " : ""}${notes}` : existingOrder.notes,
            },
            include: { items: true, branch: true },
          });

          await prisma.kdsTicket.create({
            data: {
              orderId: existingOrder.id,
              branchId,
              station: "KITCHEN",
              itemsJson: JSON.stringify(lineItems.map((l) => ({ name: l.itemName, qty: l.quantity, notes: l.notes }))),
              status: "QUEUED",
            },
          });

          await deductBranchRecipes(
            branchId,
            existingOrder.orderNumber,
            lineItems.map((l) => ({ menuItemId: l.menuItemId, quantity: l.quantity })),
            waiterName || cashierName || "صالة QR"
          );

          return NextResponse.json({
            success: true,
            appended: true,
            message: `✅ تم إضافة الأصناف بنجاح إلى فاتورة الترابيزة رقم ${tableNumber}`,
            order: updatedOrder,
          });
        }
      }
    }

    // Create New Order
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayCount = await prisma.order.count({
      where: { branchId, createdAt: { gte: todayStart } },
    });
    const totalCount = await prisma.order.count();
    const orderNumber = `SZ-${branch.code.slice(0, 3)}-${1001 + totalCount}`;

    const deliveryFee = orderType === "DELIVERY" ? branch.deliveryFee : 0;
    const finalAmount = newItemsSubtotal + deliveryFee;
    const isPaid = Boolean(payImmediately);

    const createdOrder = await prisma.order.create({
      data: {
        orderNumber,
        dailyTicketNo: todayCount + 1,
        branchId,
        orderType: orderType || "DINE_IN",
        tableId: targetTable?.id || null,
        tableNumber: tableNumber ? String(tableNumber).trim() : null,
        waiterName: waiterName || null,
        customerId: verifiedCustomer?.id || customerId || null,
        customerName: verifiedCustomer?.name || customerName || null,
        customerPhone: verifiedCustomer?.phone || (customerPhone ? customerPhone.trim().replace(/\s+/g, "") : null),
        deliveryAddress: deliveryAddress || verifiedCustomer?.defaultAddress || null,
        deliveryNotes: deliveryNotes || null,
        status: "NEW_PENDING",
        paymentStatus: isPaid ? "PAID" : "PENDING",
        paymentMethod: paymentMethod || "CASH",
        subtotal: newItemsSubtotal,
        deliveryFee,
        finalAmount,
        cashierName: cashierName || null,
        notes: notes || null,
        settledAt: isPaid ? new Date() : null,
        items: { create: lineItems },
      },
      include: { items: true, branch: true },
    });

    if (verifiedCustomer) {
      await prisma.customer.update({
        where: { id: verifiedCustomer.id },
        data: {
          lastOrderAt: new Date(),
          ...(deliveryAddress ? { defaultAddress: deliveryAddress } : {}),
          defaultBranchId: branchId,
        },
      });
    }

    if (targetTable) {
      await prisma.diningTable.update({
        where: { id: targetTable.id },
        data: { status: "OCCUPIED", activeOrderId: createdOrder.id },
      });
    }

    await prisma.kdsTicket.create({
      data: {
        orderId: createdOrder.id,
        branchId,
        station: "KITCHEN",
        itemsJson: JSON.stringify(lineItems.map((l) => ({ name: l.itemName, qty: l.quantity, notes: l.notes }))),
        status: "QUEUED",
      },
    });

    // Real-time BOM Recipe Stock Deduction in that exact Branch!
    await deductBranchRecipes(
      branchId,
      orderNumber,
      lineItems.map((l) => ({ menuItemId: l.menuItemId, quantity: l.quantity })),
      cashierName || waiterName || customerName || "العميل"
    );

    return NextResponse.json({
      success: true,
      order: createdOrder,
      message: `✅ تم إرسال الطلب ${orderNumber} للمطبخ وخصم مكونات الريسبي من مخزن ${branch.nameAr}`,
    });
  } catch (error: any) {
    console.error("Create Order Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const {
      orderId,
      action,
      status,
      paymentMethod,
      billPaymentMethod,
      cashierName,
      driverName,
      driverPhone,
    } = body;

    if (!orderId) return NextResponse.json({ success: false, error: "معرف الطلب مطلوب" }, { status: 400 });

    const existing = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, kdsTickets: true },
    });
    if (!existing) return NextResponse.json({ success: false, error: "الطلب غير موجود" }, { status: 404 });

    if (action === "SEND_TO_KITCHEN") {
      const updated = await prisma.order.update({
        where: { id: orderId },
        data: {
          status: "PREPARING",
          ...(cashierName && { cashierName }),
        },
        include: { items: true, branch: true, kdsTickets: true },
      });

      const openTickets = existing.kdsTickets.filter((t) => t.status !== "DONE");
      if (openTickets.length === 0) {
        await prisma.kdsTicket.create({
          data: {
            orderId: existing.id,
            branchId: existing.branchId,
            station: "KITCHEN",
            itemsJson: JSON.stringify(existing.items.map((l) => ({ name: l.itemName, qty: l.quantity, notes: l.notes }))),
            status: "IN_PREPARATION",
          },
        });
      } else {
        await prisma.kdsTicket.updateMany({
          where: { orderId: existing.id, status: "QUEUED" },
          data: { status: "IN_PREPARATION" },
        });
      }

      return NextResponse.json({ success: true, message: "✅ تم اعتماد الطلب وتحويله للمطبخ KDS بنجاح", order: updated });
    }

    if (action === "MARK_READY") {
      await prisma.kdsTicket.updateMany({
        where: { orderId: existing.id, status: { not: "DONE" } },
        data: { status: "DONE", completedAt: new Date() },
      });
      const updated = await prisma.order.update({
        where: { id: orderId },
        data: { status: "READY_TO_SERVE", ...(cashierName && { cashierName }) },
        include: { items: true, branch: true, kdsTickets: true },
      });
      return NextResponse.json({ success: true, message: "✅ تم تجهيز الطلب وإشعار الطيار/الويتر", order: updated });
    }

    if (action === "CANCEL") {
      await prisma.kdsTicket.updateMany({
        where: { orderId: existing.id, status: { not: "DONE" } },
        data: { status: "DONE", completedAt: new Date() },
      });
      const updated = await prisma.order.update({
        where: { id: orderId },
        data: { status: "CANCELLED", ...(cashierName && { cashierName }) },
      });
      if (existing.tableId) {
        await prisma.diningTable.update({
          where: { id: existing.tableId },
          data: { status: "AVAILABLE", activeOrderId: null },
        });
      }
      return NextResponse.json({ success: true, message: "تم إلغاء الطلب وتحرير الطاولة", order: updated });
    }

    if (action === "REQUEST_BILL") {
      const updated = await prisma.order.update({
        where: { id: orderId },
        data: { billRequested: true, billPaymentMethod: billPaymentMethod || "CASH" },
      });
      if (existing.tableId) {
        await prisma.diningTable.update({
          where: { id: existing.tableId },
          data: { status: "BILL_REQUESTED" },
        });
      }
      return NextResponse.json({ success: true, order: updated });
    }

    if (action === "SETTLE") {
      const method = paymentMethod || existing.billPaymentMethod || "CASH";
      const updated = await prisma.order.update({
        where: { id: orderId },
        data: {
          status: "COMPLETED",
          paymentStatus: "PAID",
          paymentMethod: method,
          cashierName: cashierName || existing.cashierName || "كاشير الفرع",
          settledAt: new Date(),
        },
      });
      if (existing.tableId) {
        await prisma.diningTable.update({
          where: { id: existing.tableId },
          data: { status: "AVAILABLE", activeOrderId: null },
        });
      }
      return NextResponse.json({ success: true, order: updated });
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        ...(status && { status }),
        ...(driverName !== undefined && { driverName }),
        ...(driverPhone !== undefined && { driverPhone }),
        ...(cashierName && { cashierName }),
        ...(status === "COMPLETED" && { settledAt: new Date(), paymentStatus: "PAID" }),
      },
    });

    if ((status === "COMPLETED" || status === "CANCELLED") && existing.tableId) {
      await prisma.diningTable.update({
        where: { id: existing.tableId },
        data: { status: "AVAILABLE", activeOrderId: null },
      });
    }

    return NextResponse.json({ success: true, order: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

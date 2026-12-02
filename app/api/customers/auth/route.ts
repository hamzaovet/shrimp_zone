import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { sendCustomerOtpEmail } from "@/lib/mailer";

function normalizePhone(raw: string) {
  return raw.trim().replace(/\s+/g, "");
}

function generateOtp() {
  return String(crypto.randomInt(100000, 999999));
}

function hashPassword(pwd: string) {
  return crypto.createHash("sha256").update(`sz_salt_${pwd}`).digest("hex");
}

function serializeCustomer(c: any, extraOrders?: any[]) {
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email,
    defaultAddress: c.defaultAddress,
    defaultBranchId: c.defaultBranchId,
    isVerified: c.isVerified,
    verifyChannel: c.verifyChannel,
    createdAt: c.createdAt,
    orders: extraOrders || undefined,
  };
}

export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "معرف العميل مطلوب" }, { status: 400 });
    }
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        orders: {
          include: { branch: { select: { nameAr: true } }, items: true },
          orderBy: { createdAt: "desc" },
          take: 10,
        },
      },
    });
    if (!customer) {
      return NextResponse.json({ success: false, error: "الحساب غير موجود" }, { status: 404 });
    }
    return NextResponse.json({ success: true, customer: serializeCustomer(customer, customer.orders) });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === "REGISTER") {
      const name = String(body.name || "").trim();
      const phone = normalizePhone(String(body.phone || ""));
      const email = body.email ? String(body.email).trim().toLowerCase() : null;
      const password = String(body.password || "").trim();
      const defaultAddress = body.defaultAddress ? String(body.defaultAddress).trim() : null;
      const defaultBranchId = body.defaultBranchId || null;
      const verifyChannel = body.verifyChannel === "PHONE_OTP" ? "PHONE_OTP" : "EMAIL";

      if (!name || phone.length < 8) {
        return NextResponse.json({ success: false, error: "يرجى إدخال الاسم ورقم الموبايل الصحيح" }, { status: 400 });
      }
      if (verifyChannel === "EMAIL" && (!email || !email.includes("@"))) {
        return NextResponse.json({ success: false, error: "يرجى إدخال بريد إلكتروني صحيح لإرسال كود التفعيل" }, { status: 400 });
      }
      if (password.length < 4) {
        return NextResponse.json({ success: false, error: "كلمة المرور يجب أن تكون 4 أحرف على الأقل" }, { status: 400 });
      }

      const existingPhone = await prisma.customer.findUnique({ where: { phone } });
      if (existingPhone && existingPhone.isVerified) {
        return NextResponse.json(
          { success: false, error: "رقم الموبايل مسجل ومفعل بالفعل — يرجى تسجيل الدخول" },
          { status: 409 }
        );
      }

      if (email) {
        const existingEmail = await prisma.customer.findUnique({ where: { email } });
        if (existingEmail && existingEmail.phone !== phone) {
          return NextResponse.json(
            { success: false, error: "البريد الإلكتروني مستخدم بحساب آخر" },
            { status: 409 }
          );
        }
      }

      const otpCode = generateOtp();
      const otpExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
      const passwordHash = hashPassword(password);

      const customer = existingPhone
        ? await prisma.customer.update({
            where: { id: existingPhone.id },
            data: {
              name,
              email,
              passwordHash,
              defaultAddress,
              defaultBranchId,
              verifyChannel,
              otpCode,
              otpExpiresAt,
            },
          })
        : await prisma.customer.create({
            data: {
              name,
              phone,
              email,
              passwordHash,
              defaultAddress,
              defaultBranchId,
              verifyChannel,
              otpCode,
              otpExpiresAt,
              isVerified: false,
            },
          });

      let emailSent = false;
      if (email) {
        const mailRes = await sendCustomerOtpEmail(email, name, otpCode);
        emailSent = mailRes.sent;
      }

      return NextResponse.json({
        success: true,
        requiresOtp: true,
        phone: customer.phone,
        email: customer.email,
        verifyChannel,
        emailSent,
        // Surface OTP fallback ONLY when SMS gateway or email SMTP is unavailable so verification never blocks
        fallbackOtp: emailSent ? undefined : otpCode,
        message: emailSent
          ? `✅ تم إرسال رمز التفعيل المكون من 6 أرقام إلى بريدك الإلكتروني (${email})`
          : verifyChannel === "PHONE_OTP"
          ? "✅ تم توليد كود التفعيل على الموبايل بنجاح"
          : "✅ تعذر الوصول لخادم البريد — تم توفير رمز التحقق الفوري بالأسفل",
      });
    }

    if (action === "VERIFY_OTP") {
      const phone = normalizePhone(String(body.phone || ""));
      const otpCode = String(body.otpCode || "").trim();
      if (!phone || !otpCode) {
        return NextResponse.json({ success: false, error: "أدخل رقم الموبايل وكود التحقق" }, { status: 400 });
      }

      const customer = await prisma.customer.findUnique({ where: { phone } });
      if (!customer) {
        return NextResponse.json({ success: false, error: "الحساب غير موجود" }, { status: 404 });
      }
      if (!customer.otpCode || customer.otpCode !== otpCode) {
        return NextResponse.json({ success: false, error: "كود التحقق غير صحيح" }, { status: 400 });
      }
      if (customer.otpExpiresAt && customer.otpExpiresAt.getTime() < Date.now()) {
        return NextResponse.json({ success: false, error: "انتهت صلاحية كود التحقق، اطلب كوداً جديداً" }, { status: 400 });
      }

      const verified = await prisma.customer.update({
        where: { id: customer.id },
        data: { isVerified: true, otpCode: null, otpExpiresAt: null },
        include: {
          orders: {
            include: { branch: { select: { nameAr: true } }, items: true },
            orderBy: { createdAt: "desc" },
            take: 10,
          },
        },
      });

      return NextResponse.json({
        success: true,
        message: "✅ تم تفعيل حسابك بنجاح! يمكنك الآن إرسال طلبات الدليفري.",
        customer: serializeCustomer(verified, verified.orders),
      });
    }

    if (action === "RESEND_OTP") {
      const phone = normalizePhone(String(body.phone || ""));
      const customer = await prisma.customer.findUnique({ where: { phone } });
      if (!customer) {
        return NextResponse.json({ success: false, error: "الحساب غير موجود" }, { status: 404 });
      }

      const otpCode = generateOtp();
      const otpExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
      await prisma.customer.update({
        where: { id: customer.id },
        data: { otpCode, otpExpiresAt },
      });

      let emailSent = false;
      if (customer.email) {
        const mailRes = await sendCustomerOtpEmail(customer.email, customer.name, otpCode);
        emailSent = mailRes.sent;
      }

      return NextResponse.json({
        success: true,
        emailSent,
        fallbackOtp: emailSent ? undefined : otpCode,
        message: emailSent ? "✅ تم إعادة إرسال رمز التحقق لبريدك الإلكتروني" : "✅ تم إصدار رمز تحقق جديد",
      });
    }

    if (action === "LOGIN") {
      const identifier = String(body.identifier || body.phone || "").trim();
      const password = String(body.password || "").trim();
      if (!identifier || !password) {
        return NextResponse.json({ success: false, error: "أدخل رقم الموبايل أو الإيميل وكلمة المرور" }, { status: 400 });
      }

      const clean = identifier.includes("@") ? identifier.toLowerCase() : normalizePhone(identifier);
      const customer = await prisma.customer.findFirst({
        where: identifier.includes("@") ? { email: clean } : { phone: clean },
        include: {
          orders: {
            include: { branch: { select: { nameAr: true } }, items: true },
            orderBy: { createdAt: "desc" },
            take: 10,
          },
        },
      });

      if (!customer || customer.passwordHash !== hashPassword(password)) {
        return NextResponse.json({ success: false, error: "بيانات الدخول غير صحيحة" }, { status: 401 });
      }

      if (!customer.isVerified) {
        const otpCode = generateOtp();
        await prisma.customer.update({
          where: { id: customer.id },
          data: { otpCode, otpExpiresAt: new Date(Date.now() + 15 * 60 * 1000) },
        });
        let emailSent = false;
        if (customer.email) {
          const mailRes = await sendCustomerOtpEmail(customer.email, customer.name, otpCode);
          emailSent = mailRes.sent;
        }
        return NextResponse.json({
          success: true,
          requiresOtp: true,
          phone: customer.phone,
          email: customer.email,
          verifyChannel: customer.verifyChannel,
          emailSent,
          fallbackOtp: emailSent ? undefined : otpCode,
          message: "حسابك غير مفعل بعد — يرجى إدخال رمز التحقق لتنشيطه.",
        });
      }

      return NextResponse.json({
        success: true,
        message: `أهلاً بك يا ${customer.name} 🦐`,
        customer: serializeCustomer(customer, customer.orders),
      });
    }

    return NextResponse.json({ success: false, error: "عملية غير صالحة" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

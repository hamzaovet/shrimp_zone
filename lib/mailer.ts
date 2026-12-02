import nodemailer from "nodemailer";

export async function sendCustomerOtpEmail(
  toEmail: string,
  customerName: string,
  otpCode: string
): Promise<{ sent: boolean; error?: string }> {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  if (!user || !pass) {
    return { sent: false, error: "SMTP credentials not configured" };
  }

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: `"Shrimp Zone شرمب زون" <${user}>`,
      to: toEmail,
      subject: `رمز تفعيل حسابك في شرمب زون: ${otpCode}`,
      html: `
        <div dir="rtl" style="font-family: Tahoma, Arial, sans-serif; background:#f8fafc; padding:24px;">
          <div style="max-width:520px; margin:auto; background:#ffffff; border-radius:20px; border:1px solid #e2e8f0; overflow:hidden;">
            <div style="background:#0f172a; color:#ffffff; padding:20px 24px; text-align:center;">
              <h2 style="margin:0; font-size:20px; color:#fb923c;">شرمب زون • SHRIMP ZONE 🦐</h2>
              <p style="margin:6px 0 0; font-size:12px; color:#cbd5e1;">تأكيد حساب الدليفري الرسمي — الخط الساخن 15911</p>
            </div>
            <div style="padding:24px; color:#0f172a; line-height:1.8;">
              <p style="font-size:15px; font-weight:bold;">أهلاً بك يا ${customerName} 👋</p>
              <p style="font-size:13px; color:#475569;">شكراً لتسجيلك في خدمة الدليفري السريع من شرمب زون. استخدم رمز التحقق التالي لتفعيل حسابك:</p>
              <div style="margin:20px auto; text-align:center; background:#fff7ed; border:2px dashed #ea580c; border-radius:16px; padding:16px;">
                <span style="font-size:30px; font-weight:900; letter-spacing:8px; color:#c2410c; font-family:monospace;">${otpCode}</span>
              </div>
              <p style="font-size:12px; color:#64748b;">الرمز صالح لمدة 15 دقيقة. لو لم تطلب هذا الرمز تجاهل هذه الرسالة.</p>
            </div>
          </div>
        </div>
      `,
    });

    return { sent: true };
  } catch (err: any) {
    return { sent: false, error: err?.message || "SMTP send failed" };
  }
}

import nodemailer from "nodemailer";

interface SendOtpEmailParams {
  to: string;
  otp: string;
  type: "sign-in" | "email-verification" | "forget-password" | "change-email";
}

/**
 * ساخت اتصال SMTP از متغیرهای محیطی؛ اگر تنظیم نشده باشد null برمی‌گرداند
 */
function getMailer() {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  if (!smtpUser || !smtpPass) return null;

  // پورت ۵۸۷ (STARTTLS) روی شبکه‌هایی که ۴۶۵ را می‌بندند هم کار می‌کند
  const smtpPort = Number(process.env.SMTP_PORT || "587");
  return {
    from: process.env.SMTP_FROM || `"فروشگاه من" <${smtpUser}>`,
    transporter: nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
      // پیش‌فرض nodemailer ۲ دقیقه است؛ کاربر نباید این‌قدر منتظر بماند
      connectionTimeout: 15000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    }),
  };
}

/**
 * ارسال ایمیل حاوی کد ۶ رقمی فعال‌سازی / تایید حساب کاربری
 */
export async function sendVerificationOtpEmail({
  to,
  otp,
  type,
}: SendOtpEmailParams) {
  const mailer = getMailer();

  // در محیط لوکال اگر تنظیمات ایمیل هنوز وارد نشده باشد، کد در کنسول سرور چاپ می‌شود
  if (!mailer) {
    console.warn(
      `\n========================================\n` +
        `[EMAIL DEV FALLBACK - SMTP تنظیم نشده است]\n` +
        `گیرنده: ${to}\n` +
        `نوع: ${type}\n` +
        `کد تایید (OTP): ${otp}\n` +
        `========================================\n`
    );
    return;
  }

  const subjectMap: Record<SendOtpEmailParams["type"], string> = {
    "email-verification": "کد فعال‌سازی حساب کاربری | فروشگاه من",
    "sign-in": "کد ورود به حساب کاربری | فروشگاه من",
    "forget-password": "کد بازیابی رمز عبور | فروشگاه من",
    "change-email": "کد تغییر ایمیل | فروشگاه من",
  };

  const titleMap: Record<SendOtpEmailParams["type"], string> = {
    "email-verification": "تایید و فعال‌سازی حساب کاربری",
    "sign-in": "ورود با کد یکبار مصرف",
    "forget-password": "بازیابی رمز عبور",
    "change-email": "تایید تغییر ایمیل",
  };

  const html = `
    <div dir="rtl" style="font-family: Tahoma, Arial, sans-serif; background-color: #f8fafc; padding: 32px 16px; color: #0f172a;">
      <div style="max-width: 480px; margin: 0 auto; background-color: #ffffff; border-radius: 20px; border: 1px solid #e2e8f0; padding: 32px; box-shadow: 0 4px 20px rgba(0,0,0,0.04);">
        <h1 style="margin: 0 0 12px; font-size: 20px; font-weight: 800; color: #0f172a; text-align: center;">
          فروشگاه من
        </h1>
        <p style="margin: 0 0 24px; font-size: 14px; color: #475569; text-align: center;">
          ${titleMap[type]}
        </p>

        <div style="background-color: #f1f5f9; border-radius: 16px; padding: 20px; text-align: center; margin-bottom: 24px;">
          <p style="margin: 0 0 8px; font-size: 12px; color: #64748b;">
            کد فعال‌سازی ۶ رقمی شما:
          </p>
          <div style="font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #0f172a; direction: ltr;">
            ${otp}
          </div>
        </div>

        <p style="margin: 0 0 12px; font-size: 13px; line-height: 1.7; color: #475569;">
          لطفاً این کد را در صفحه فعال‌سازی وارد کنید. این کد تا <strong>۵ دقیقه</strong> دیگر معتبر است.
        </p>
        <p style="margin: 0; font-size: 12px; color: #94a3b8;">
          اگر شما این درخواست را ثبت نکرده‌اید، این ایمیل را نادیده بگیرید.
        </p>
      </div>
    </div>
  `;

  await mailer.transporter.sendMail({
    from: mailer.from,
    to,
    subject: subjectMap[type],
    html,
  });
}

/**
 * ایمیل خوش‌آمدگویی عضویت در باشگاه مشتریان
 */
export async function sendNewsletterWelcomeEmail(to: string) {
  const mailer = getMailer();

  if (!mailer) {
    console.warn(`[EMAIL DEV FALLBACK - SMTP تنظیم نشده است] ایمیل عضویت باشگاه برای ${to}`);
    return;
  }

  const siteUrl = process.env.BETTER_AUTH_URL || "http://localhost:3000";

  const html = `
    <div dir="rtl" style="font-family: Tahoma, Arial, sans-serif; background-color: #f8fafc; padding: 32px 16px; color: #0f172a;">
      <div style="max-width: 480px; margin: 0 auto; background-color: #ffffff; border-radius: 20px; border: 1px solid #e2e8f0; padding: 32px;">
        <h1 style="margin: 0 0 12px; font-size: 20px; font-weight: 800; text-align: center;">
          به باشگاه مشتریان فروشگاه من خوش آمدید!
        </h1>
        <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.8; color: #475569;">
          عضویت شما با موفقیت انجام شد. از این پس کدهای تخفیف، حراج‌های ویژه و محصولات جدید را زودتر از همه در همین ایمیل دریافت می‌کنید.
        </p>
        <div style="text-align: center; margin-bottom: 20px;">
          <a href="${siteUrl}" style="display: inline-block; background-color: #0f172a; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 700; padding: 12px 28px; border-radius: 12px;">
            مشاهده فروشگاه
          </a>
        </div>
        <p style="margin: 0; font-size: 12px; color: #94a3b8;">
          اگر شما این عضویت را درخواست نکرده‌اید، این ایمیل را نادیده بگیرید.
        </p>
      </div>
    </div>
  `;

  await mailer.transporter.sendMail({
    from: mailer.from,
    to,
    subject: "عضویت در باشگاه مشتریان | فروشگاه من",
    html,
  });
}

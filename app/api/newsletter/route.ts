import { NextResponse } from "next/server";
import { z } from "zod";
import { sendNewsletterWelcomeEmail } from "@/lib/email";

const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email("فرمت ایمیل وارد شده نامعتبر است"),
});

// shortcut: محدودیت ارسال در حافظه سرور است و با ری‌استارت یا چند instance از بین می‌رود؛ برای production از Redis یا دیتابیس استفاده شود
const lastSentAt = new Map<string, number>();
const COOLDOWN_MS = 10 * 60 * 1000;

function isRateLimited(key: string) {
  const now = Date.now();
  const last = lastSentAt.get(key);
  if (last && now - last < COOLDOWN_MS) return true;
  lastSentAt.set(key, now);
  return false;
}

/**
 * POST /api/newsletter
 * عضویت در باشگاه مشتریان و ارسال ایمیل خوش‌آمدگویی
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "فرمت درخواست نامعتبر است" }, { status: 400 });
  }

  const validation = newsletterSchema.safeParse(body);
  if (!validation.success) {
    return NextResponse.json(
      { error: validation.error.issues[0]?.message || "ایمیل نامعتبر است" },
      { status: 400 }
    );
  }

  const { email } = validation.data;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";

  // جلوگیری از سوءاستفاده برای ارسال ایمیل انبوه به دیگران
  if (isRateLimited(`email:${email}`) || isRateLimited(`ip:${ip}`)) {
    return NextResponse.json(
      { error: "درخواست شما قبلاً ثبت شده است. لطفاً چند دقیقه دیگر دوباره تلاش کنید." },
      { status: 429 }
    );
  }

  try {
    await sendNewsletterWelcomeEmail(email);
    return NextResponse.json({ message: "عضویت شما ثبت شد و ایمیل خوش‌آمدگویی ارسال گردید." });
  } catch (error) {
    console.error("Failed to send newsletter email:", error);
    lastSentAt.delete(`email:${email}`);
    lastSentAt.delete(`ip:${ip}`);
    return NextResponse.json(
      { error: "ارسال ایمیل با خطا مواجه شد. لطفاً بعداً دوباره تلاش کنید." },
      { status: 500 }
    );
  }
}

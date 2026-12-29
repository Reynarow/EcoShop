import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyApiAuth } from "@/lib/session";
import { usableDiscountCodeWhere } from "@/lib/discount";
import { discountCodeField } from "@/lib/validations/discount";

/**
 * POST /api/discounts/validate
 * بررسی کد تخفیف در صفحه تسویه حساب (فقط کاربر لاگین‌شده، تا حدس زدن کدها سخت‌تر شود)
 * مصرف واقعی کد هنگام ثبت سفارش انجام می‌شود.
 */
export async function POST(request: Request) {
  const authCheck = await verifyApiAuth(request);
  if (authCheck.error) return authCheck.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "فرمت درخواست نامعتبر است" }, { status: 400 });
  }

  const validation = z.object({ code: discountCodeField }).safeParse(body);
  if (!validation.success) {
    return NextResponse.json({ error: "کد تخفیف نامعتبر است" }, { status: 400 });
  }

  try {
    const code = await prisma.discountCode.findFirst({
      where: usableDiscountCodeWhere(validation.data.code),
      select: { code: true, percent: true },
    });

    if (!code) {
      return NextResponse.json(
        { error: "کد تخفیف نامعتبر، منقضی یا به سقف استفاده رسیده است." },
        { status: 404 }
      );
    }

    return NextResponse.json(code);
  } catch (error) {
    console.error("Failed to validate discount code:", error);
    return NextResponse.json({ error: "خطا در بررسی کد تخفیف" }, { status: 500 });
  }
}

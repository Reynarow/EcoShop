import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyApiAdmin } from "@/lib/session";
import { createDiscountCodeSchema } from "@/lib/validations/discount";

/**
 * GET /api/discounts
 * لیست کدهای تخفیف (فقط ADMIN)
 */
export async function GET(request: Request) {
  const authCheck = await verifyApiAdmin(request);
  if (authCheck.error) return authCheck.error;

  try {
    const codes = await prisma.discountCode.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json(codes);
  } catch (error) {
    console.error("Failed to fetch discount codes:", error);
    return NextResponse.json({ error: "خطا در دریافت کدهای تخفیف" }, { status: 500 });
  }
}

/**
 * POST /api/discounts
 * ساخت کد تخفیف جدید (فقط ADMIN)
 */
export async function POST(request: Request) {
  const authCheck = await verifyApiAdmin(request);
  if (authCheck.error) return authCheck.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "فرمت JSON ارسالی نامعتبر است" }, { status: 400 });
  }

  const validation = createDiscountCodeSchema.safeParse(body);
  if (!validation.success) {
    return NextResponse.json(
      {
        error: "اطلاعات وارد شده معتبر نیست",
        details: validation.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { code, percent, maxUses, expiresAt } = validation.data;

  try {
    const created = await prisma.discountCode.create({
      data: {
        code,
        percent,
        maxUses: maxUses ?? null,
        // تا پایان روز انتخاب‌شده به وقت تهران معتبر است
        expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59+03:30`) : null,
      },
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002") {
      return NextResponse.json(
        { error: "این کد تخفیف قبلاً ساخته شده است", details: { code: ["کد تکراری است"] } },
        { status: 409 }
      );
    }
    console.error("Failed to create discount code:", error);
    return NextResponse.json({ error: "خطا در ساخت کد تخفیف" }, { status: 500 });
  }
}

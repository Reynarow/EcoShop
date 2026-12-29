import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyApiAdmin } from "@/lib/session";
import { updateDiscountCodeSchema } from "@/lib/validations/discount";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function parseId(paramsPromise: Promise<{ id: string }>): Promise<number | null> {
  const { id } = await paramsPromise;
  const num = Number(id);
  return Number.isInteger(num) && num > 0 ? num : null;
}

const notFound = () => NextResponse.json({ error: "کد تخفیف یافت نشد" }, { status: 404 });

/**
 * PATCH /api/discounts/[id]
 * فعال یا غیرفعال کردن کد تخفیف (فقط ADMIN)
 */
export async function PATCH(request: Request, { params }: RouteContext) {
  const authCheck = await verifyApiAdmin(request);
  if (authCheck.error) return authCheck.error;

  const id = await parseId(params);
  if (id === null) return NextResponse.json({ error: "شناسه نامعتبر است" }, { status: 400 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "فرمت JSON ارسالی نامعتبر است" }, { status: 400 });
  }

  const validation = updateDiscountCodeSchema.safeParse(body);
  if (!validation.success) {
    return NextResponse.json({ error: "وضعیت نامعتبر است" }, { status: 400 });
  }

  try {
    const updated = await prisma.discountCode.update({
      where: { id },
      data: { active: validation.data.active },
    });
    return NextResponse.json(updated);
  } catch (error) {
    if ((error as { code?: string })?.code === "P2025") return notFound();
    console.error("Failed to update discount code:", error);
    return NextResponse.json({ error: "خطا در به‌روزرسانی کد تخفیف" }, { status: 500 });
  }
}

/**
 * DELETE /api/discounts/[id]
 * حذف کد تخفیف (فقط ADMIN). سفارش‌های قبلی متن کد را نگه می‌دارند.
 */
export async function DELETE(request: Request, { params }: RouteContext) {
  const authCheck = await verifyApiAdmin(request);
  if (authCheck.error) return authCheck.error;

  const id = await parseId(params);
  if (id === null) return NextResponse.json({ error: "شناسه نامعتبر است" }, { status: 400 });

  try {
    await prisma.discountCode.delete({ where: { id } });
    return NextResponse.json({ message: "کد تخفیف حذف شد" });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2025") return notFound();
    console.error("Failed to delete discount code:", error);
    return NextResponse.json({ error: "خطا در حذف کد تخفیف" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyApiAuth, verifyApiAdmin } from "@/lib/session";
import { updateOrderStatusSchema } from "@/lib/validations/order";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function parseOrderId(paramsPromise: Promise<{ id: string }>): Promise<number | null> {
  const { id } = await paramsPromise;
  const orderId = Number(id);

  if (!Number.isInteger(orderId) || orderId <= 0) {
    return null;
  }

  return orderId;
}

/**
 * GET /api/orders/[id]
 * دریافت جزئیات یک سفارش
 * - فقط صاحب سفارش یا مدیر سیستم حق مشاهده آن را دارند
 */
export async function GET(request: Request, { params }: RouteContext) {
  const authCheck = await verifyApiAuth(request);
  if (authCheck.error) {
    return authCheck.error;
  }

  const { user } = authCheck;
  const orderId = await parseOrderId(params);

  if (orderId === null) {
    return NextResponse.json(
      { error: "شناسه سفارش نامعتبر است" },
      { status: 400 }
    );
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: "سفارش مورد نظر یافت نشد" },
        { status: 404 }
      );
    }

    // بررسی مالکیت سفارش: فقط کاربر صاحب سفارش یا مدیر اجازه دیدن دارند
    if (order.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "شما اجازه دسترسی به این سفارش را ندارید" },
        { status: 403 }
      );
    }

    return NextResponse.json(order, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch order:", error);
    return NextResponse.json(
      { error: "خطا در دریافت اطلاعات سفارش" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/orders/[id]
 * تغییر وضعیت سفارش (فقط ADMIN)
 */
export async function PATCH(request: Request, { params }: RouteContext) {
  const authCheck = await verifyApiAdmin(request);
  if (authCheck.error) {
    return authCheck.error;
  }

  const orderId = await parseOrderId(params);
  if (orderId === null) {
    return NextResponse.json(
      { error: "شناسه سفارش نامعتبر است" },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch (err) {
    console.error("Invalid JSON in PATCH order:", err);
    return NextResponse.json(
      { error: "فرمت بدنه درخواست نامعتبر است" },
      { status: 400 }
    );
  }

  const validation = updateOrderStatusSchema.safeParse(body);
  if (!validation.success) {
    return NextResponse.json(
      { error: "وضعیت انتخابی نامعتبر است" },
      { status: 400 }
    );
  }

  const newStatus = validation.data.status;

  try {
    const existing = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "سفارش مورد نظر یافت نشد" },
        { status: 404 }
      );
    }

    // موجودی کالاهای سفارش لغوشده برگشت خورده؛ برگرداندن آن به جریان باعث ناهمخوانی انبار می‌شود
    if (existing.status === "CANCELLED" && newStatus !== "CANCELLED") {
      return NextResponse.json(
        { error: "سفارش لغوشده قابل بازگردانی نیست" },
        { status: 400 }
      );
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      // فقط درخواستی که واقعاً وضعیت را به لغو تغییر داد موجودی را برمی‌گرداند (جلوگیری از برگشت دوباره)
      const { count: justCancelled } =
        newStatus === "CANCELLED"
          ? await tx.order.updateMany({
              where: { id: orderId, status: { not: "CANCELLED" } },
              data: { status: "CANCELLED" },
            })
          : { count: 0 };

      if (justCancelled === 1) {
        if (existing.discountCode) {
          // سهم استفاده از کد تخفیف به کد برمی‌گردد
          await tx.discountCode.updateMany({
            where: { code: existing.discountCode, usedCount: { gt: 0 } },
            data: { usedCount: { decrement: 1 } },
          });
        }
        for (const item of existing.items) {
          if (item.productId === null) continue; // محصول حذف شده است
          await tx.product.updateMany({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      return tx.order.update({
        where: { id: orderId },
        data: { status: newStatus },
        include: { items: true },
      });
    });

    return NextResponse.json(
      {
        message: "وضعیت سفارش با موفقیت به‌روزرسانی شد",
        order: updatedOrder,
      },
      { status: 200 }
    );
  } catch (error) {
    if ((error as { code?: string })?.code === "P2025") {
      return NextResponse.json(
        { error: "سفارش مورد نظر یافت نشد" },
        { status: 404 }
      );
    }
    console.error("Failed to update order status:", error);
    return NextResponse.json(
      { error: "خطا در به‌روزرسانی وضعیت سفارش" },
      { status: 500 }
    );
  }
}

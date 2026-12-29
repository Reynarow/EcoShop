import { prisma } from "@/lib/prisma";

/**
 * شرط قابل‌استفاده بودن کد تخفیف: فعال، منقضی‌نشده و نرسیده به سقف استفاده
 */
export function usableDiscountCodeWhere(code: string) {
  return {
    code,
    active: true,
    AND: [
      { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
      { OR: [{ maxUses: null }, { usedCount: { lt: prisma.discountCode.fields.maxUses } }] },
    ],
  };
}

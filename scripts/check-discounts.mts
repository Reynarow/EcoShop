// بررسی منطق اعتبار کد تخفیف روی دیتابیس واقعی (کدهای آزمایشی در پایان حذف می‌شوند). اجرا: npx tsx scripts/check-discounts.mts
import { PrismaPg } from "@prisma/adapter-pg";
import "dotenv/config";
import assert from "node:assert/strict";
import { PrismaClient } from "../lib/generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const where = (code: string) => ({
  code,
  active: true,
  AND: [
    { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
    { OR: [{ maxUses: null }, { usedCount: { lt: prisma.discountCode.fields.maxUses } }] },
  ],
});
const P = "ZZTEST_";
try {
  await prisma.discountCode.createMany({ data: [
    { code: P + "OK", percent: 10 },
    { code: P + "FULL", percent: 10, maxUses: 2, usedCount: 2 },
    { code: P + "LEFT", percent: 10, maxUses: 2, usedCount: 1 },
    { code: P + "OFF", percent: 10, active: false },
    { code: P + "OLD", percent: 10, expiresAt: new Date(Date.now() - 1000) },
  ]});
  for (const [c, exp] of [["OK", true], ["FULL", false], ["LEFT", true], ["OFF", false], ["OLD", false]] as const) {
    const found = !!(await prisma.discountCode.findFirst({ where: where(P + c) }));
    assert.equal(found, exp, c);
    console.log("ok", c, found);
  }
  // مصرف اتمیک: LEFT یک بار دیگر مصرف می‌شود، بار دوم نه
  const first = await prisma.discountCode.updateMany({ where: where(P + "LEFT"), data: { usedCount: { increment: 1 } } });
  const second = await prisma.discountCode.updateMany({ where: where(P + "LEFT"), data: { usedCount: { increment: 1 } } });
  assert.equal(first.count, 1); assert.equal(second.count, 0);
  console.log("ok atomic claim", first.count, second.count);
} finally {
  await prisma.discountCode.deleteMany({ where: { code: { startsWith: P } } });
  await prisma.$disconnect();
}

import { z } from "zod";

export const discountCodeField = z
  .string({ message: "کد تخفیف الزامی است" })
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9_-]{3,30}$/, "کد تخفیف باید ۳ تا ۳۰ کاراکتر و فقط حروف انگلیسی، عدد، - یا _ باشد");

/**
 * اسکیمای ساخت کد تخفیف توسط مدیر
 */
export const createDiscountCodeSchema = z.object({
  code: discountCodeField,
  percent: z
    .number({ message: "درصد تخفیف باید عدد باشد" })
    .int("درصد تخفیف باید عدد صحیح باشد")
    .min(1, "حداقل تخفیف ۱ درصد است")
    .max(90, "حداکثر تخفیف ۹۰ درصد است"),
  maxUses: z
    .number({ message: "سقف استفاده باید عدد باشد" })
    .int()
    .positive("سقف استفاده باید حداقل ۱ باشد")
    .nullable()
    .optional(),
  // تاریخ میلادی YYYY-MM-DD از input نوع date؛ کد تا پایان همان روز (به وقت تهران) معتبر است
  expiresAt: z.iso.date("تاریخ انقضا نامعتبر است").nullable().optional(),
});

export const updateDiscountCodeSchema = z.object({
  active: z.boolean({ message: "وضعیت نامعتبر است" }),
});

export type CreateDiscountCodeInput = z.infer<typeof createDiscountCodeSchema>;

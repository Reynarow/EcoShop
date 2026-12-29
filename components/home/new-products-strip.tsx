"use client";

import { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowLeft } from "lucide-react";
import ProductCard, { type Product } from "@/components/products/product-card";

/**
 * نوار افقی محصولات جدید (اسکرول با انگشت در موبایل و دکمه‌ها در دسکتاپ)
 */
export default function NewProductsStrip({ products }: { products: Product[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, startX: 0, startScroll: 0, moved: false });

  // کشیدن با ماوس؛ در موبایل اسکرول لمسی خود مرورگر کار می‌کند
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const el = e.currentTarget;
    drag.current = { active: true, startX: e.clientX, startScroll: el.scrollLeft, moved: false };
    el.style.scrollSnapType = "none"; // اسنپ حین کشیدن با حرکت ماوس تداخل دارد
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d.active) return;
    const dx = e.clientX - d.startX;
    if (Math.abs(dx) > 5) d.moved = true;
    e.currentTarget.scrollLeft = d.startScroll - dx;
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current.active) return;
    drag.current.active = false;
    e.currentTarget.style.scrollSnapType = "";
  };

  // اگر کاربر کشیده، کلیک روی کارت (رفتن به صفحه محصول یا افزودن به سبد) اجرا نشود
  const onClickCapture = (e: React.MouseEvent) => {
    if (drag.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      drag.current.moved = false;
    }
  };

  // در صفحه راست‌چین، حرکت به جلو یعنی اسکرول به سمت چپ (مقدار منفی)
  const scroll = (direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (el) el.scrollBy({ left: -direction * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <section className="container mx-auto px-4 py-6 md:py-10">
      <div className="relative rounded-3xl bg-primary p-3 md:p-4">
        <div
          ref={scrollerRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerLeave={endDrag}
          onClickCapture={onClickCapture}
          onDragStart={(e) => e.preventDefault()}
          className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 select-none md:cursor-grab md:active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {/* کارت عنوان در ابتدای نوار */}
          <div className="flex w-32 shrink-0 snap-start flex-col items-center justify-center gap-3 px-2 text-center text-primary-foreground sm:w-40">
            <h2 className="text-lg font-black leading-snug sm:text-xl">
              جدیدترین
              <br />
              محصولات
            </h2>
            <Link
              href="#products"
              className="inline-flex items-center gap-1 text-xs font-bold opacity-90 hover:opacity-100"
            >
              <span>مشاهده همه</span>
              <ArrowLeft className="size-3.5" />
            </Link>
          </div>

          {products.map((product) => (
            <div key={product.id} className="w-44 shrink-0 snap-start sm:w-56">
              <ProductCard product={product} />
            </div>
          ))}
        </div>

        {/* دکمه‌های پیمایش فقط در دسکتاپ */}
        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label="محصولات قبلی"
          className="absolute right-1 top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-lg transition hover:bg-muted md:flex cursor-pointer"
        >
          <ChevronRight className="size-5" />
        </button>
        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label="محصولات بعدی"
          className="absolute left-1 top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-lg transition hover:bg-muted md:flex cursor-pointer"
        >
          <ChevronLeft className="size-5" />
        </button>
      </div>
    </section>
  );
}

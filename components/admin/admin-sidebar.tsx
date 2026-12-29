"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ShoppingCart, Package, Store, ShieldCheck, TicketPercent } from "lucide-react";

type AdminSidebarProps = {
  adminName: string;
  pendingOrders: number;
  lowStockProducts: number;
};

/**
 * منوی کناری پنل مدیریت؛ در دسکتاپ ستون ثابت کنار صفحه و در موبایل نوار افقی بالای صفحه
 */
export default function AdminSidebar({ adminName, pendingOrders, lowStockProducts }: AdminSidebarProps) {
  const pathname = usePathname();

  const items = [
    { href: "/admin", label: "داشبورد", icon: LayoutDashboard, badge: 0, badgeTitle: "" },
    { href: "/admin/orders", label: "سفارش‌ها", icon: ShoppingCart, badge: pendingOrders, badgeTitle: "سفارش در انتظار" },
    { href: "/admin/products", label: "محصولات", icon: Package, badge: lowStockProducts, badgeTitle: "کالای رو به اتمام" },
    { href: "/admin/discounts", label: "کدهای تخفیف", icon: TicketPercent, badge: 0, badgeTitle: "" },
  ];

  return (
    <aside className="lg:sticky lg:top-24 lg:w-60 lg:shrink-0 lg:self-start">
      <div className="rounded-2xl border border-border/70 bg-card p-2 shadow-xs lg:p-3">
        {/* هویت مدیر، فقط در دسکتاپ */}
        <div className="hidden items-center gap-3 border-b border-border/60 px-2 pb-3 mb-2 lg:flex">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShieldCheck className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-black text-foreground">پنل مدیریت</p>
            <p className="truncate text-[11px] text-muted-foreground">{adminName}</p>
          </div>
        </div>

        <nav aria-label="منوی پنل مدیریت" className="flex gap-1 overflow-x-auto lg:flex-col [scrollbar-width:none]">
          {items.map((item) => {
            const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="size-4.5 shrink-0" />
                <span>{item.label}</span>
                {item.badge > 0 && (
                  <span
                    title={`${item.badge.toLocaleString("fa-IR")} ${item.badgeTitle}`}
                    className={`mr-auto rounded-full px-1.5 min-w-5 text-center text-[11px] leading-5 ${
                      active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {item.badge.toLocaleString("fa-IR")}
                  </span>
                )}
              </Link>
            );
          })}

          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:mt-2 lg:border-t lg:border-border/60 lg:rounded-t-none lg:pt-3"
          >
            <Store className="size-4.5 shrink-0" />
            <span>مشاهده فروشگاه</span>
          </Link>
        </nav>
      </div>
    </aside>
  );
}

import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { LOW_STOCK_THRESHOLD } from "@/lib/utils";
import AdminSidebar from "@/components/admin/admin-sidebar";

export const metadata = {
  title: "پنل مدیریت | فروشگاه من",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // بررسی امنیتی سمت سرور: کاربر باید لاگین بوده و نقش ADMIN داشته باشد
  const admin = await requireAdmin();

  const [pendingOrders, lowStockProducts] = await Promise.all([
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.product.count({ where: { stock: { lte: LOW_STOCK_THRESHOLD } } }),
  ]).catch((error) => {
    console.error("Failed to load admin sidebar counts:", error);
    return [0, 0];
  });

  return (
    <div className="container mx-auto max-w-7xl px-4 py-6 lg:py-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        <AdminSidebar
          adminName={admin.name}
          pendingOrders={pendingOrders}
          lowStockProducts={lowStockProducts}
        />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}

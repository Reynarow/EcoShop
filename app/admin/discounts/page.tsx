"use client";

import { useState, useEffect } from "react";
import { TicketPercent, Plus, Trash2, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type DiscountCode = {
  id: number;
  code: string;
  percent: number;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  active: boolean;
  createdAt: string;
};

const dateFmt = new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "long", day: "numeric" });

function getCodeStatus(c: DiscountCode) {
  if (!c.active) return { label: "غیرفعال", className: "bg-muted text-muted-foreground" };
  if (c.expiresAt && new Date(c.expiresAt) < new Date())
    return { label: "منقضی", className: "bg-destructive/10 text-destructive" };
  if (c.maxUses !== null && c.usedCount >= c.maxUses)
    return { label: "تمام‌شده", className: "bg-amber-500/15 text-amber-700 dark:text-amber-400" };
  return { label: "فعال", className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" };
}

export default function AdminDiscountsPage() {
  const [codes, setCodes] = useState<DiscountCode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // فرم ساخت کد
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState("10");
  const [maxUses, setMaxUses] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/discounts")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "خطا در دریافت کدهای تخفیف");
        if (!cancelled) {
          setCodes(data);
          setLoadError(null);
        }
      })
      .catch((err: Error) => !cancelled && setLoadError(err.message))
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  useEffect(() => {
    if (!notification) return;
    const t = setTimeout(() => setNotification(null), 4000);
    return () => clearTimeout(t);
  }, [notification]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setIsCreating(true);
    try {
      const res = await fetch("/api/discounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          percent: Number(percent),
          maxUses: maxUses ? Number(maxUses) : null,
          expiresAt: expiresAt || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.details) setFieldErrors(data.details);
        setNotification({ type: "error", message: data.error || "خطا در ساخت کد تخفیف" });
        return;
      }
      setCode("");
      setMaxUses("");
      setExpiresAt("");
      setNotification({ type: "success", message: `کد ${data.code} ساخته شد` });
      setRefreshKey((k) => k + 1);
    } catch {
      setNotification({ type: "error", message: "خطای ارتباط با سرور" });
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggle = async (c: DiscountCode) => {
    setBusyId(c.id);
    try {
      const res = await fetch(`/api/discounts/${c.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !c.active }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCodes((prev) => prev.map((x) => (x.id === c.id ? data : x)));
    } catch (err) {
      setNotification({ type: "error", message: (err as Error).message || "خطا در تغییر وضعیت" });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (c: DiscountCode) => {
    if (!window.confirm(`کد «${c.code}» حذف شود؟`)) return;
    setBusyId(c.id);
    try {
      const res = await fetch(`/api/discounts/${c.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCodes((prev) => prev.filter((x) => x.id !== c.id));
      setNotification({ type: "success", message: "کد تخفیف حذف شد" });
    } catch (err) {
      setNotification({ type: "error", message: (err as Error).message || "خطا در حذف کد" });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main>
      {notification && (
        <div
          role="alert"
          className={`fixed bottom-6 left-6 z-50 flex items-center gap-2 rounded-2xl p-4 shadow-xl text-xs font-bold animate-in fade-in slide-in-from-bottom-4 duration-200 ${
            notification.type === "success" ? "bg-emerald-600 text-white" : "bg-destructive text-white"
          }`}
        >
          {notification.type === "success" ? <CheckCircle2 className="size-4" /> : <AlertCircle className="size-4" />}
          <span>{notification.message}</span>
        </div>
      )}

      <div className="border-b border-border/60 pb-6">
        <h1 className="text-2xl font-black text-foreground sm:text-3xl">کدهای تخفیف</h1>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          ساخت و مدیریت کدهایی که مشتری هنگام تسویه حساب وارد می‌کند. تخفیف روی جمع سبد خرید اعمال می‌شود.
        </p>
      </div>

      {/* فرم ساخت کد جدید */}
      <form
        onSubmit={handleCreate}
        className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-border/70 bg-card p-5 shadow-xs sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
      >
        <div className="space-y-1.5 lg:col-span-2">
          <Label htmlFor="dc-code" className="text-xs font-semibold">
            کد <span className="text-destructive">*</span>
          </Label>
          <Input
            id="dc-code"
            dir="ltr"
            placeholder="YALDA1405"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            required
            className="font-mono uppercase"
          />
          {fieldErrors.code && <p className="text-[11px] text-destructive">{fieldErrors.code[0]}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dc-percent" className="text-xs font-semibold">
            درصد تخفیف <span className="text-destructive">*</span>
          </Label>
          <Input
            id="dc-percent"
            type="number"
            min={1}
            max={90}
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
            required
          />
          {fieldErrors.percent && <p className="text-[11px] text-destructive">{fieldErrors.percent[0]}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dc-max" className="text-xs font-semibold">
            سقف استفاده (اختیاری)
          </Label>
          <Input
            id="dc-max"
            type="number"
            min={1}
            placeholder="نامحدود"
            value={maxUses}
            onChange={(e) => setMaxUses(e.target.value)}
          />
          {fieldErrors.maxUses && <p className="text-[11px] text-destructive">{fieldErrors.maxUses[0]}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dc-exp" className="text-xs font-semibold">
            تاریخ انقضا (اختیاری)
          </Label>
          <Input id="dc-exp" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
          {fieldErrors.expiresAt && <p className="text-[11px] text-destructive">{fieldErrors.expiresAt[0]}</p>}
        </div>
        <Button type="submit" disabled={isCreating} className="rounded-xl font-bold gap-1.5 sm:col-span-2 lg:col-span-5 lg:w-fit cursor-pointer">
          {isCreating ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          <span>ساخت کد تخفیف</span>
        </Button>
      </form>

      {/* لیست کدها */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-border/70 bg-card shadow-xs">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
            <Loader2 className="size-5 animate-spin text-primary" />
            <span>در حال بارگذاری...</span>
          </div>
        ) : loadError ? (
          <div className="py-16 text-center text-sm text-destructive">{loadError}</div>
        ) : codes.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
            <TicketPercent className="size-10 opacity-40" />
            <p className="text-sm">هنوز کد تخفیفی ساخته نشده است</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-border/60 bg-muted/40 text-xs font-bold text-muted-foreground">
                <tr>
                  <th className="py-3.5 px-4">کد</th>
                  <th className="py-3.5 px-4">تخفیف</th>
                  <th className="py-3.5 px-4">استفاده</th>
                  <th className="py-3.5 px-4">انقضا</th>
                  <th className="py-3.5 px-4">وضعیت</th>
                  <th className="py-3.5 px-4 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {codes.map((c) => {
                  const status = getCodeStatus(c);
                  return (
                    <tr key={c.id} className="hover:bg-muted/30">
                      <td className="py-3 px-4 font-mono font-black text-foreground" dir="ltr">
                        {c.code}
                      </td>
                      <td className="py-3 px-4 font-bold text-primary">٪{c.percent.toLocaleString("fa-IR")}</td>
                      <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
                        {c.usedCount.toLocaleString("fa-IR")} از{" "}
                        {c.maxUses === null ? "نامحدود" : c.maxUses.toLocaleString("fa-IR")}
                      </td>
                      <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
                        {c.expiresAt ? dateFmt.format(new Date(c.expiresAt)) : "بدون انقضا"}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${status.className}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busyId === c.id}
                            onClick={() => handleToggle(c)}
                            className="rounded-lg text-xs cursor-pointer"
                          >
                            {c.active ? "غیرفعال کن" : "فعال کن"}
                          </Button>
                          <button
                            type="button"
                            disabled={busyId === c.id}
                            onClick={() => handleDelete(c)}
                            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive cursor-pointer disabled:opacity-50"
                            aria-label={`حذف کد ${c.code}`}
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}

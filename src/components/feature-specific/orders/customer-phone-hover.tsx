import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { getCustomerStats } from "@/services/customer-service";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Star } from "lucide-react";
import type { ReactNode } from "react";

const money = new Intl.NumberFormat("en-DZ", {
  style: "currency",
  currency: "DZD",
  maximumFractionDigits: 0,
});

function formatDay(value?: string | Date | null) {
  if (!value) return "—";
  const date = new Date(value);
  // The API sends Go's zero date (year 1) when the customer has no such event.
  if (Number.isNaN(date.getTime()) || date.getFullYear() < 2000) return "—";
  return format(date, "d MMM yyyy");
}

function rateTone(rate: number) {
  if (rate >= 70) return { text: "text-emerald-600 dark:text-emerald-400", bar: "bg-emerald-500" };
  if (rate >= 40) return { text: "text-amber-600 dark:text-amber-400", bar: "bg-amber-500" };
  return { text: "text-red-600 dark:text-red-400", bar: "bg-red-500" };
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="truncate text-sm font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

// Mounted only while the tooltip is open, so stats are fetched on hover, not per row.
function CustomerStatsCard({ phone, companyId }: { phone: string; companyId?: number | null }) {
  const { data, isLoading } = useQuery({
    queryKey: ["customer-stats", companyId, phone],
    queryFn: () => getCustomerStats(phone, companyId!),
    enabled: !!companyId,
    staleTime: 60_000,
    retry: 1,
  });

  if (isLoading) {
    return (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  const stats = data?.data?.stats;
  if (!stats) {
    return <p className="text-sm text-muted-foreground">Customer stats unavailable.</p>;
  }

  const reviews = data?.data?.reviews;
  const isFirstOrder = stats.total_orders <= 1 && stats.delivered_orders === 0;
  const rate = Math.min(100, Math.max(0, stats.delivery_rate));
  const tone = rateTone(rate);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold tabular-nums">{phone}</span>
        {!!reviews?.count && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Star className="size-3 fill-amber-400 text-amber-400" aria-hidden />
            {reviews.average_rating.toFixed(1)} ({reviews.count})
          </span>
        )}
      </div>

      {isFirstOrder ? (
        <p className="rounded-md bg-muted px-2 py-1.5 text-xs text-muted-foreground">
          New customer — no delivery history yet
        </p>
      ) : (
        <div className="space-y-1">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-muted-foreground">Delivery rate</span>
            <span className={cn("text-lg font-semibold leading-none tabular-nums", tone.text)}>
              {Math.round(rate)}%
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className={cn("h-full rounded-full", tone.bar)} style={{ width: `${rate}%` }} />
          </div>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
        <Stat label="Total orders" value={stats.total_orders.toLocaleString()} />
        <Stat label="Delivered" value={stats.delivered_orders.toLocaleString()} />
        <Stat label="Store sales" value={stats.total_sales_count.toLocaleString()} />
        <Stat label="Store revenue" value={money.format(stats.total_sales)} />
        <Stat label="Last order" value={formatDay(stats.last_order_date)} />
        <Stat label="Last delivered" value={formatDay(stats.last_delivered_date)} />
      </dl>
    </div>
  );
}

export default function CustomerPhoneHover({
  phone,
  companyId,
  className,
}: {
  phone?: string | null;
  companyId?: number | null;
  className?: string;
}) {
  if (!phone) return <span className={className}>—</span>;

  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            tabIndex={0}
            className={cn(
              "cursor-help rounded-sm underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring",
              className
            )}
          >
            {phone}
          </span>
        </TooltipTrigger>
        <TooltipContent
          side="right"
          align="start"
          collisionPadding={12}
          aria-label={`Customer stats for ${phone}`}
          className="w-64 border bg-popover p-3 text-left text-popover-foreground shadow-lg"
        >
          <CustomerStatsCard phone={phone} companyId={companyId} />
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

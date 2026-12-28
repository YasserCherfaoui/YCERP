import {
  glassInput,
  glassSurface,
} from "@/components/feature-specific/company-warehouse/inventory-page-shell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { InventoryItemTransactionLog } from "@/models/data/inventory.model";
import { getInventoryItemTransactionLogs } from "@/services/inventory-service";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarRange,
  Clock,
  Hash,
  Layers,
  Loader2,
  Minus,
  User,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type RangePreset = "1h" | "3h" | "1d" | "1w" | "custom";

const RANGE_PRESETS: Array<{ value: RangePreset; label: string; ms?: number }> = [
  { value: "1h", label: "Last hour", ms: 60 * 60 * 1000 },
  { value: "3h", label: "Last 3h", ms: 3 * 60 * 60 * 1000 },
  { value: "1d", label: "Last day", ms: 24 * 60 * 60 * 1000 },
  { value: "1w", label: "Last week", ms: 7 * 24 * 60 * 60 * 1000 },
  { value: "custom", label: "Custom" },
];

const toLocalDateTimeInput = (date: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const formatAxisTime = (ts: number, preset: RangePreset) => {
  const d = new Date(ts);
  if (preset === "1h" || preset === "3h" || preset === "1d") {
    return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
  });
};

const formatFullTime = (ts: number) =>
  new Date(ts).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const formatReferenceType = (type?: string) =>
  type ? type.replace(/_/g, " ") : "";

const getActorLabel = (l: InventoryItemTransactionLog) =>
  l.administrator?.full_name ||
  l.franchise_administrator?.full_name ||
  l.user?.full_name ||
  l.administrator?.email ||
  l.franchise_administrator?.email ||
  l.user?.email ||
  (l.administrator_id ? `Admin #${l.administrator_id}` : null) ||
  (l.franchise_administrator_id
    ? `Franchise Admin #${l.franchise_administrator_id}`
    : null) ||
  (l.user_id ? `User #${l.user_id}` : null) ||
  "System";

interface ChartPoint {
  id: number;
  ts: number;
  quantityBefore: number;
  quantityAfter: number;
  quantityChange: number;
  actor: string;
  comment?: string;
  referenceType?: string;
  referenceId?: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ChartPoint }>;
}

function GlassPointTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  const isPositive = p.quantityChange > 0;
  const isNegative = p.quantityChange < 0;
  const refLabel = formatReferenceType(p.referenceType);

  return (
    <div className="min-w-[230px] max-w-[280px] overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 text-slate-900 text-xs shadow-[0_18px_45px_-12px_rgba(15,23,42,0.35)] backdrop-blur-xl dark:border-white/15 dark:bg-slate-950/95 dark:text-slate-100 dark:shadow-[0_20px_50px_-14px_rgba(0,0,0,0.85)]">
      <div
        className={cn(
          "h-1 w-full bg-gradient-to-r",
          isPositive
            ? "from-emerald-400 via-emerald-500 to-teal-500"
            : isNegative
              ? "from-rose-400 via-red-500 to-orange-500"
              : "from-violet-400 via-indigo-500 to-sky-500"
        )}
      />
      <div className="space-y-2.5 p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground tabular-nums">
            <Clock className="h-3 w-3 opacity-70" />
            <span>{formatFullTime(p.ts)}</span>
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums shadow-sm",
              isPositive
                ? "bg-emerald-600 text-white"
                : isNegative
                  ? "bg-red-600 text-white"
                  : "bg-muted text-foreground"
            )}
          >
            {isPositive ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : isNegative ? (
              <ArrowDownRight className="h-3 w-3" />
            ) : (
              <Minus className="h-3 w-3" />
            )}
            {isPositive ? `+${p.quantityChange}` : p.quantityChange}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/80 px-2.5 py-2 dark:border-white/10 dark:bg-white/[0.05]">
          <div className="flex items-center gap-2 tabular-nums">
            <span className="text-muted-foreground font-medium">
              {p.quantityBefore}
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/70" />
            <span className="text-sm font-bold text-foreground">
              {p.quantityAfter}
            </span>
          </div>
          <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            in stock
          </span>
        </div>

        {p.comment && (
          <p className="text-[11px] leading-relaxed text-foreground/85 line-clamp-2 break-words">
            {p.comment}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10px]">
          <span className="inline-flex items-center gap-1 rounded-full bg-muted/80 px-2 py-0.5 text-muted-foreground max-w-[160px]">
            <User className="h-2.5 w-2.5 shrink-0" />
            <span className="truncate">{p.actor}</span>
          </span>
          <span className="inline-flex items-center gap-0.5 rounded-full bg-violet-500/10 px-2 py-0.5 font-mono font-medium text-violet-700 dark:text-violet-300">
            <Hash className="h-2.5 w-2.5" />
            {p.id}
          </span>
          {refLabel && (
            <span className="inline-flex items-center rounded-full border border-white/60 bg-white/60 px-2 py-0.5 capitalize text-muted-foreground dark:border-white/10 dark:bg-white/[0.06]">
              {refLabel}
              {p.referenceId ? ` #${p.referenceId}` : ""}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

interface StockDotProps {
  cx?: number;
  cy?: number;
  payload?: ChartPoint;
  totalPoints: number;
}

function StockDot({ cx, cy, payload, totalPoints }: StockDotProps) {
  if (cx == null || cy == null || !payload || totalPoints > 45) return null;
  const fill =
    payload.quantityChange > 0
      ? "#059669"
      : payload.quantityChange < 0
        ? "#dc2626"
        : "#6366f1";
  return (
    <circle
      cx={cx}
      cy={cy}
      r={4}
      fill={fill}
      stroke="#ffffff"
      strokeWidth={2}
      style={{ filter: "drop-shadow(0 1px 2px rgba(15,23,42,0.28))" }}
    />
  );
}

interface Props {
  inventoryItemId: number;
  active: boolean;
}

export default function TransactionsLogGraph({ inventoryItemId, active }: Props) {
  const [preset, setPreset] = useState<RangePreset>("1d");
  const [customFrom, setCustomFrom] = useState(() =>
    toLocalDateTimeInput(new Date(Date.now() - 24 * 60 * 60 * 1000))
  );
  const [customTo, setCustomTo] = useState(() => toLocalDateTimeInput(new Date()));

  const { data, isLoading, isError } = useQuery({
    queryKey: ["inventory-item-transaction-logs-all", inventoryItemId],
    queryFn: () => getInventoryItemTransactionLogs(inventoryItemId),
    enabled: active && inventoryItemId > 0,
    staleTime: 30_000,
  });

  const { points, summary, yDomain, deltaDomain } = useMemo(() => {
    const rawLogs = data?.data ?? [];
    const now = Date.now();

    let startMs = 0;
    let endMs = Number.POSITIVE_INFINITY;
    if (preset === "custom") {
      const parsedFrom = customFrom ? new Date(customFrom).getTime() : Number.NaN;
      const parsedTo = customTo ? new Date(customTo).getTime() : Number.NaN;
      startMs = Number.isNaN(parsedFrom) ? 0 : parsedFrom;
      endMs = Number.isNaN(parsedTo) ? Number.POSITIVE_INFINITY : parsedTo;
    } else {
      const def = RANGE_PRESETS.find((r) => r.value === preset);
      if (def?.ms) {
        startMs = now - def.ms;
        endMs = now;
      }
    }

    const filtered: ChartPoint[] = rawLogs
      .map((l) => ({
        id: l.ID,
        ts: new Date(l.CreatedAt).getTime(),
        quantityBefore: l.quantity_before,
        quantityAfter: l.quantity_after,
        quantityChange: l.quantity_change,
        actor: getActorLabel(l),
        comment: l.comment,
        referenceType: l.reference_type,
        referenceId: l.reference_id,
      }))
      .filter((p) => !Number.isNaN(p.ts) && p.ts >= startMs && p.ts <= endMs)
      .sort((a, b) => a.ts - b.ts || a.id - b.id);

    let added = 0;
    let removed = 0;
    let minQ = Number.POSITIVE_INFINITY;
    let maxQ = Number.NEGATIVE_INFINITY;
    let minDelta = 0;
    let maxDelta = 0;
    for (const p of filtered) {
      if (p.quantityChange > 0) added += p.quantityChange;
      else if (p.quantityChange < 0) removed += Math.abs(p.quantityChange);
      if (p.quantityAfter < minQ) minQ = p.quantityAfter;
      if (p.quantityAfter > maxQ) maxQ = p.quantityAfter;
      if (p.quantityChange < minDelta) minDelta = p.quantityChange;
      if (p.quantityChange > maxDelta) maxDelta = p.quantityChange;
    }

    const pad = maxQ === minQ ? Math.max(2, Math.round(maxQ * 0.15)) : Math.max(1, Math.ceil((maxQ - minQ) * 0.15));
    const domain: [number, number] =
      filtered.length === 0 ? [0, 10] : [Math.max(0, minQ - pad), maxQ + pad];

    const dMin = minDelta < 0 ? minDelta - Math.max(1, Math.ceil(Math.abs(minDelta) * 0.25)) : 0;
    const dMax = maxDelta > 0 ? maxDelta + Math.max(1, Math.ceil(maxDelta * 0.2)) : 0;
    const dDomain: [number, number] =
      filtered.length === 0 || (dMin === 0 && dMax === 0) ? [-1, 1] : [dMin, dMax];

    return {
      points: filtered,
      yDomain: domain,
      deltaDomain: dDomain,
      summary: {
        count: filtered.length,
        added,
        removed,
        net: added - removed,
        starting: filtered.length > 0 ? filtered[0].quantityBefore : null,
        ending: filtered.length > 0 ? filtered[filtered.length - 1].quantityAfter : null,
      },
    };
  }, [data, preset, customFrom, customTo]);

  return (
    <div className="space-y-4">
      {/* Modern glass segmented filter bar */}
      <div className="space-y-2.5">
        <div
          className={cn(
            "grid grid-cols-2 gap-1 p-1 sm:grid-cols-5",
            glassSurface,
            "rounded-2xl"
          )}
        >
          {RANGE_PRESETS.map((r) => {
            const isActive = preset === r.value;
            const Icon = r.value === "custom" ? CalendarRange : Clock;
            return (
              <button
                key={r.value}
                type="button"
                onClick={() => setPreset(r.value)}
                className={cn(
                  "flex h-9 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-medium transition-all",
                  isActive
                    ? "bg-gradient-to-r from-violet-500 to-indigo-500 text-white shadow-md shadow-violet-500/25"
                    : "text-muted-foreground hover:bg-white/60 hover:text-foreground dark:hover:bg-white/10"
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 opacity-85" />
                <span className="truncate">{r.label}</span>
              </button>
            );
          })}
        </div>

        {preset === "custom" && (
          <div className={cn("grid gap-3 p-3 sm:grid-cols-2", glassSurface)}>
            <div className="space-y-1">
              <Label
                htmlFor="tx-graph-from"
                className="text-[11px] font-medium text-muted-foreground"
              >
                From
              </Label>
              <Input
                id="tx-graph-from"
                type="datetime-local"
                className={cn("h-9 rounded-xl border-white/60 text-xs", glassInput)}
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label
                htmlFor="tx-graph-to"
                className="text-[11px] font-medium text-muted-foreground"
              >
                To
              </Label>
              <Input
                id="tx-graph-to"
                type="datetime-local"
                className={cn("h-9 rounded-xl border-white/60 text-xs", glassInput)}
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>

      {isLoading && (
        <div className="flex flex-col items-center justify-center gap-2 py-14 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-violet-500" />
          <span>Loading chart data…</span>
        </div>
      )}

      {isError && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-6 text-center text-sm text-destructive">
          Failed to load transaction logs for chart.
        </div>
      )}

      {!isLoading && !isError && (
        <>
          {/* Glass KPI tiles */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className={cn("flex items-center gap-3 p-3", glassSurface)}>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-500 text-white shadow-md shadow-violet-500/25">
                <Activity className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">Movements</p>
                <p className="text-lg font-bold leading-tight tabular-nums">
                  {summary.count}
                </p>
              </div>
            </div>

            <div className={cn("flex items-center gap-3 p-3", glassSurface)}>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/25">
                <ArrowUpRight className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">Added</p>
                <span className="mt-0.5 inline-flex rounded-md bg-emerald-600 px-2 py-0.5 text-sm font-bold leading-none text-white tabular-nums">
                  +{summary.added}
                </span>
              </div>
            </div>

            <div className={cn("flex items-center gap-3 p-3", glassSurface)}>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-md shadow-rose-500/25">
                <ArrowDownRight className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">Removed</p>
                <span className="mt-0.5 inline-flex rounded-md bg-red-600 px-2 py-0.5 text-sm font-bold leading-none text-white tabular-nums">
                  -{summary.removed}
                </span>
              </div>
            </div>

            <div className={cn("flex items-center gap-3 p-3", glassSurface)}>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-500 text-white shadow-md shadow-sky-500/25">
                <Layers className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">Net / Stock</p>
                <div className="mt-0.5 flex items-center gap-1.5 tabular-nums">
                  <span
                    className={cn(
                      "inline-flex rounded-md px-1.5 py-0.5 text-xs font-bold leading-none",
                      summary.net > 0
                        ? "bg-emerald-600 text-white"
                        : summary.net < 0
                          ? "bg-red-600 text-white"
                          : "bg-muted text-foreground"
                    )}
                  >
                    {summary.net > 0 ? `+${summary.net}` : summary.net}
                  </span>
                  <span className="text-sm font-bold text-foreground">
                    {summary.ending ?? "—"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {points.length === 0 ? (
            <div
              className={cn(
                "flex flex-col items-center justify-center gap-2 border-dashed py-14 text-sm text-muted-foreground",
                glassSurface
              )}
            >
              <BarChart3 className="h-7 w-7 opacity-40" />
              <span>No transactions in the selected time range.</span>
            </div>
          ) : (
            <div className="space-y-3.5">
              {/* Stock Level Area Chart */}
              <div className={cn("overflow-hidden p-4", glassSurface)}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-foreground">
                      Stock level over time
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      Stock trajectory after each transaction · hover a point for details
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-medium text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <span className="size-2 rounded-full bg-emerald-600" />
                      Added
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="size-2 rounded-full bg-red-600" />
                      Removed
                    </span>
                  </div>
                </div>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={points}
                      margin={{ top: 10, right: 14, left: 0, bottom: 2 }}
                    >
                      <defs>
                        <linearGradient id="stockStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#8b5cf6" />
                          <stop offset="50%" stopColor="#6366f1" />
                          <stop offset="100%" stopColor="#0ea5e9" />
                        </linearGradient>
                        <linearGradient id="stockAreaFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#6366f1" stopOpacity={0.34} />
                          <stop offset="55%" stopColor="#8b5cf6" stopOpacity={0.14} />
                          <stop offset="100%" stopColor="#0ea5e9" stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        vertical={false}
                        strokeDasharray="4 4"
                        stroke="currentColor"
                        strokeOpacity={0.1}
                      />
                      <XAxis
                        dataKey="ts"
                        type="number"
                        domain={["dataMin", "dataMax"]}
                        padding={{ left: 10, right: 10 }}
                        tickFormatter={(v) => formatAxisTime(Number(v), preset)}
                        tick={{ fontSize: 11, fill: "currentColor", opacity: 0.6 }}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={36}
                      />
                      <YAxis
                        allowDecimals={false}
                        domain={yDomain}
                        tick={{ fontSize: 11, fill: "currentColor", opacity: 0.6 }}
                        tickLine={false}
                        axisLine={false}
                        width={36}
                      />
                      {summary.starting != null && (
                        <ReferenceLine
                          y={summary.starting}
                          stroke="#8b5cf6"
                          strokeDasharray="3 3"
                          strokeOpacity={0.45}
                        />
                      )}
                      <Tooltip
                        content={<GlassPointTooltip />}
                        cursor={{
                          stroke: "#6366f1",
                          strokeWidth: 1,
                          strokeDasharray: "4 4",
                          strokeOpacity: 0.55,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="quantityAfter"
                        stroke="url(#stockStrokeGrad)"
                        strokeWidth={2.5}
                        fill="url(#stockAreaFill)"
                        dot={(dotProps) => (
                          <StockDot
                            key={dotProps.payload?.id ?? dotProps.index}
                            cx={dotProps.cx}
                            cy={dotProps.cy}
                            payload={dotProps.payload}
                            totalPoints={points.length}
                          />
                        )}
                        activeDot={{
                          r: 6,
                          stroke: "#6366f1",
                          strokeWidth: 3,
                          fill: "#ffffff",
                        }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Movement Volume Bar Chart */}
              <div className={cn("overflow-hidden p-4", glassSurface)}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-foreground">
                      Quantity delta per transaction
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      Each bar is one transaction in chronological order · additions above zero, removals below
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-medium text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <span className="size-2 rounded-full bg-emerald-500" />
                      +{summary.added}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="size-2 rounded-full bg-rose-500" />
                      -{summary.removed}
                    </span>
                  </div>
                </div>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={points}
                      barCategoryGap="24%"
                      margin={{ top: 12, right: 14, left: 0, bottom: 2 }}
                    >
                      <defs>
                        <linearGradient id="barPosGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#34d399" stopOpacity={1} />
                          <stop offset="100%" stopColor="#059669" stopOpacity={0.85} />
                        </linearGradient>
                        <linearGradient id="barNegGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#dc2626" stopOpacity={0.9} />
                          <stop offset="100%" stopColor="#fb7185" stopOpacity={1} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        vertical={false}
                        strokeDasharray="4 4"
                        stroke="currentColor"
                        strokeOpacity={0.12}
                      />
                      <XAxis
                        dataKey="id"
                        tickFormatter={(id) => {
                          const match = points.find((p) => p.id === id);
                          return match ? formatAxisTime(match.ts, preset) : "";
                        }}
                        tick={{ fontSize: 11, fill: "currentColor", opacity: 0.65 }}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={24}
                      />
                      <YAxis
                        allowDecimals={false}
                        domain={deltaDomain}
                        tickFormatter={(v) => (Number(v) > 0 ? `+${v}` : String(v))}
                        tick={{ fontSize: 11, fill: "currentColor", opacity: 0.65 }}
                        tickLine={false}
                        axisLine={false}
                        width={40}
                      />
                      <ReferenceLine
                        y={0}
                        stroke="currentColor"
                        strokeOpacity={0.35}
                      />
                      <Tooltip
                        content={<GlassPointTooltip />}
                        cursor={{ fill: "rgba(99, 102, 241, 0.12)", radius: 6 }}
                      />
                      <Bar
                        dataKey="quantityChange"
                        maxBarSize={42}
                        minPointSize={6}
                        radius={[6, 6, 0, 0]}
                      >
                        {points.map((entry) => (
                          <Cell
                            key={entry.id}
                            fill={
                              entry.quantityChange > 0
                                ? "url(#barPosGrad)"
                                : entry.quantityChange < 0
                                  ? "url(#barNegGrad)"
                                  : "#94a3b8"
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

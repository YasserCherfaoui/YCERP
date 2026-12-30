import { RootState } from "@/app/store";
import CompanySalesActionsDropdown from "@/components/feature-specific/company-sales/algiers/company-sales-actions-dropdown";
import {
  createSaleExchangeColumns,
  createSaleReturnColumns,
  mapExchangesToRows,
  mapReturnsToRows,
} from "@/components/feature-specific/sales/sale-activity-columns";
import {
  applySalesDateRange,
  SalesActivityTabs,
} from "@/components/feature-specific/sales/sales-activity-tabs";
import { liquidGlass, tile } from "@/components/feature-specific/crm/crm-theme";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DatePickerWithRange } from "@/components/ui/date-range-picker";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  getAlgiersSalesTotal,
  getCompanyAlgiersSales,
  getCompanySaleExchanges,
  getCompanySaleReturns,
  getSalesCount,
} from "@/services/sale-service";
import { useQuery } from "@tanstack/react-query";
import { endOfDay, startOfDay } from "date-fns";
import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { companySalesColumns } from "./company-sales-columns";

export default function ({
  appearance = "legacy",
}: {
  appearance?: "legacy" | "desk";
}) {
  const isDesk = appearance === "desk";
  const company = useSelector((state: RootState) => state.company.company);
  if (!company) return;

  const [dateRange, setDateRange] = useState({
    from: startOfDay(new Date()),
    to: endOfDay(new Date()),
  });
  const datesEnabled = !!dateRange.from && !!dateRange.to;

  const { data: todayTotal } = useQuery({
    queryKey: ["sales-total-today", company.ID, "algiers"],
    queryFn: () =>
      getAlgiersSalesTotal(
        company.ID,
        startOfDay(new Date()),
        endOfDay(new Date())
      ),
  });

  const { data: rangeTotal } = useQuery({
    queryKey: ["sales-total-range", company.ID, "algiers", dateRange.from, dateRange.to],
    queryFn: () => getAlgiersSalesTotal(company.ID, dateRange.from, dateRange.to),
    enabled: datesEnabled,
  });

  const { data: salesCount } = useQuery({
    queryKey: ["sales-count", company.ID, "algiers"],
    queryFn: () =>
      getSalesCount({
        company_id: company.ID.toString(),
        start_date: startOfDay(new Date()).toISOString(),
        end_date: endOfDay(new Date()).toISOString(),
        sale_type: "algiers",
      }),
  });

  const { data: rangeSalesCount } = useQuery({
    queryKey: ["sales-count-range", company.ID, "algiers", dateRange.from, dateRange.to],
    queryFn: () =>
      getSalesCount({
        company_id: company.ID.toString(),
        start_date: dateRange.from.toISOString(),
        end_date: dateRange.to.toISOString(),
        sale_type: "algiers",
      }),
    enabled: datesEnabled,
  });

  const { data } = useQuery({
    queryKey: ["sales", company.ID, "algiers", dateRange.from, dateRange.to],
    queryFn: () => getCompanyAlgiersSales(company.ID, dateRange),
    enabled: datesEnabled,
  });
  const { data: returnsData } = useQuery({
    queryKey: ["sales", "returns", company.ID, "algiers", dateRange.from, dateRange.to],
    queryFn: () => getCompanySaleReturns(company.ID, dateRange, "algiers"),
    enabled: datesEnabled,
  });
  const { data: exchangesData } = useQuery({
    queryKey: ["sales", "exchanges", company.ID, "algiers", dateRange.from, dateRange.to],
    queryFn: () => getCompanySaleExchanges(company.ID, dateRange, "algiers"),
    enabled: datesEnabled,
  });
  const { toast } = useToast();

  const returnsColumns = useMemo(
    () =>
      createSaleReturnColumns((sale) =>
        sale ? <CompanySalesActionsDropdown sale={sale} /> : null
      ),
    []
  );
  const exchangesColumns = useMemo(
    () =>
      createSaleExchangeColumns((sale) =>
        sale ? <CompanySalesActionsDropdown sale={sale} /> : null
      ),
    []
  );

  useEffect(() => {
    toast({
      title: "Sales Loaded",
      description: `Loaded ${data?.data?.length} sales`,
    });
  }, [data?.data, toast]);

  const countClassName = isDesk
    ? "flex items-center gap-2 text-sm text-muted-foreground"
    : "text-lg text-white flex items-center gap-2";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className={isDesk ? cn("overflow-hidden", liquidGlass) : undefined}>
          <CardHeader>
            <CardTitle className={isDesk ? "text-base" : undefined}>Today's Sales Total</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">
              {new Intl.NumberFormat("en-DZ", {
                style: "currency",
                currency: "DZD",
              }).format(todayTotal?.data?.total_amount || 0)}
            </p>
            {todayTotal?.data?.total_benefit && (
              <p className={cn("font-bold", isDesk ? "text-emerald-600 dark:text-emerald-300" : "text-green-500")}>
                Benefit:{" "}
                {new Intl.NumberFormat("en-DZ", {
                  style: "currency",
                  currency: "DZD",
                }).format(todayTotal.data.total_benefit)}
              </p>
            )}
            <div className={countClassName}>
              <p>
                <span className="font-bold">{salesCount?.data?.sales_count}</span>{" "}
                sales
              </p>
              <p>
                <span className="font-bold">
                  {salesCount?.data?.sale_items_count}
                </span>{" "}
                items
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className={isDesk ? cn("overflow-hidden", liquidGlass) : undefined}>
          <CardHeader>
            <CardTitle className={isDesk ? "text-base" : undefined}>Custom Range Sales Total</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <DatePickerWithRange
              date={{
                from: dateRange.from,
                to: dateRange.to,
              }}
              onSelect={(range) => applySalesDateRange(range, setDateRange)}
            />
            <p className="text-3xl font-bold">
              {new Intl.NumberFormat("en-DZ", {
                style: "currency",
                currency: "DZD",
              }).format(rangeTotal?.data?.total_amount || 0)}
            </p>
            {rangeTotal?.data?.total_benefit && (
              <p className={cn("font-bold", isDesk ? "text-emerald-600 dark:text-emerald-300" : "text-green-500")}>
                Benefit:{" "}
                {new Intl.NumberFormat("en-DZ", {
                  style: "currency",
                  currency: "DZD",
                }).format(rangeTotal.data.total_benefit)}
              </p>
            )}
            <div className={countClassName}>
              <p>
                <span className="font-bold">
                  {rangeSalesCount?.data?.sales_count}
                </span>{" "}
                sales
              </p>
              <p>
                <span className="font-bold">
                  {rangeSalesCount?.data?.sale_items_count}
                </span>{" "}
                items
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {isDesk ? null : <Separator className="my-4" />}

      {isDesk ? (
        <Card className={cn("overflow-hidden", liquidGlass)}>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <span className={cn("flex size-9 items-center justify-center rounded-lg", tile.sky.icon)}>
                <span className="text-xs font-semibold tabular-nums">
                  {rangeSalesCount?.data?.sales_count ?? 0}
                </span>
              </span>
              <CardTitle className="text-base">Sales activity</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <SalesActivityTabs
              sales={data?.data ?? []}
              returnsRows={mapReturnsToRows(returnsData?.data)}
              exchangesRows={mapExchangesToRows(exchangesData?.data)}
              salesColumns={companySalesColumns}
              returnsColumns={returnsColumns}
              exchangesColumns={exchangesColumns}
              dateRange={dateRange}
              onDateRangeChange={setDateRange}
            />
          </CardContent>
        </Card>
      ) : (
        <SalesActivityTabs
          sales={data?.data ?? []}
          returnsRows={mapReturnsToRows(returnsData?.data)}
          exchangesRows={mapExchangesToRows(exchangesData?.data)}
          salesColumns={companySalesColumns}
          returnsColumns={returnsColumns}
          exchangesColumns={exchangesColumns}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
        />
      )}
    </div>
  );
}

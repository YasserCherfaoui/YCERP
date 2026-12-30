import { RootState } from "@/app/store";
import { DeskPageHeader } from "@/components/common/desk-page-header";
import { DeskPageShell } from "@/components/common/desk-page-shell";
import CompanySupplierBillsTable from "@/components/feature-specific/company-supplier/company-supplier-bills-table";
import RecordPaymentDialog from "@/components/feature-specific/company-supplier/record-payment-dialog";
import { liquidGlass, tile } from "@/components/feature-specific/crm/crm-theme";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { getSupplier } from "@/services/supplier-service";
import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { useLocation, useParams } from "react-router-dom";

const TOTAL_CARDS = [
  { key: "Paid", label: "Paid", colors: tile.emerald },
  { key: "Due", label: "Due", colors: tile.amber },
  { key: "Total", label: "Total", colors: tile.indigo },
] as const;

function formatDzd(value: number) {
  return new Intl.NumberFormat("en-DZ", {
    style: "currency",
    currency: "DZD",
  }).format(value);
}

export default function CompanySupplierDeskPage({
  onSwitchView,
}: {
  onSwitchView?: () => void;
}) {
  const { supplierID } = useParams();
  const companyFromStore = useSelector((state: RootState) => state.company.company);
  const userCompany = useSelector((state: RootState) => state.user.company);
  const { pathname } = useLocation();
  const isModerator = pathname.includes("moderator");
  const company = isModerator ? userCompany : companyFromStore;
  const { data } = useQuery({
    queryKey: ["supplier"],
    queryFn: () => getSupplier(parseInt(supplierID ?? "0")),
  });
  const supplier = data?.data;

  return (
    <DeskPageShell className="pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DeskPageHeader
        eyebrow={company?.company_name}
        title={supplier?.supplier.name ?? "Supplier"}
        description={supplier?.supplier.address || "Supplier bills, payments, and balance."}
        backDestination="Suppliers"
        onSwitchView={onSwitchView}
        actions={
          !isModerator && supplier ? <RecordPaymentDialog supplier={supplier} /> : undefined
        }
      />

      {!isModerator && supplier ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {TOTAL_CARDS.map((item) => (
            <Card key={item.key} className={cn("overflow-hidden", liquidGlass)}>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <span className={cn("flex size-9 items-center justify-center rounded-lg", item.colors.icon)}>
                    <span className="text-xs font-semibold">{item.label.charAt(0)}</span>
                  </span>
                  <CardTitle className="text-base">{item.label}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold tracking-tight">
                  {formatDzd(supplier.totals[item.key])}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      <CompanySupplierBillsTable appearance="desk" />
    </DeskPageShell>
  );
}

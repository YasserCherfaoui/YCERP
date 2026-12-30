import { liquidGlass } from "@/components/feature-specific/crm/crm-theme";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { cn } from "@/lib/utils";
import { getSupplierBills } from "@/services/supplier-service";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { supplierBillsColumns } from "./company-supplier-bills-columns";

export default function ({
  appearance = "legacy",
}: {
  appearance?: "legacy" | "desk";
}) {
  const { supplierID } = useParams();
  const { data } = useQuery({
    queryKey: ["supplier-bills"],
    queryFn: () => getSupplierBills(parseInt(supplierID ?? "0")),
    enabled: !!supplierID,
  });
  const table = (
    <DataTable searchColumn="supplier_bill_id" columns={supplierBillsColumns} data={data?.data ?? []} />
  );

  if (appearance === "desk") {
    return (
      <Card className={cn("overflow-hidden", liquidGlass)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Supplier bills</CardTitle>
          <CardDescription>
            {(data?.data?.length ?? 0).toLocaleString()} bills
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">{table}</CardContent>
      </Card>
    );
  }

  return <div>{table}</div>;
}

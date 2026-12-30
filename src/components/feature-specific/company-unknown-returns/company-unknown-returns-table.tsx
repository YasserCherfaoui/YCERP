import { RootState } from "@/app/store";
import { companyUnknownReturnsColumns } from "@/components/feature-specific/company-unknown-returns/company-unknown-returns-columns";
import { liquidGlass } from "@/components/feature-specific/crm/crm-theme";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { cn } from "@/lib/utils";
import { getCompanyUnknownReturns } from "@/services/return-service";
import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";

export default function ({
  appearance = "legacy",
}: {
  appearance?: "legacy" | "desk";
}) {
  let company = useSelector((state: RootState) => state.company.company);
  const { pathname } = useLocation();
  const isModerator = pathname.includes("moderator");
  if (isModerator) {
    company = useSelector((state: RootState) => state.user.company);
  }
  const { data } = useQuery({
    queryKey: ["company-unknown-returns"],
    queryFn: () => getCompanyUnknownReturns(company?.ID ?? 0),
    enabled: !!company?.ID,
  });
  const table = (
    <DataTable
      searchColumn="id"
      data={data?.data ?? []}
      columns={companyUnknownReturnsColumns}
    />
  );

  if (appearance === "desk") {
    return (
      <Card className={cn("overflow-hidden", liquidGlass)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Unknown returns</CardTitle>
          <CardDescription>
            {(data?.data?.length ?? 0).toLocaleString()} recorded returns
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">{table}</CardContent>
      </Card>
    );
  }

  return <div>{table}</div>;
}

import { RootState } from "@/app/store";
import { liquidGlass } from "@/components/feature-specific/crm/crm-theme";
import { usersColumns } from "@/components/feature-specific/iam/users_columns";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { cn } from "@/lib/utils";
import { getUsersByCompany } from "@/services/user-service";
import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";

export default function ({
  appearance = "legacy",
}: {
  appearance?: "legacy" | "desk";
}) {
  const company = useSelector((state: RootState) => state.company.company);
  const { data: users } = useQuery({
    queryKey: ["iam", company?.ID ?? 0],
    queryFn: () => getUsersByCompany(company?.ID ?? 0),
    enabled: !!company,
  });
  const table = (
    <DataTable
      columns={usersColumns}
      data={users?.data ?? []}
      searchColumn="full_name"
    />
  );

  if (appearance === "desk") {
    return (
      <Card className={cn("overflow-hidden", liquidGlass)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Users</CardTitle>
          <CardDescription>
            {(users?.data?.length ?? 0).toLocaleString()} people with access
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">{table}</CardContent>
      </Card>
    );
  }

  return <div>{table}</div>;
}

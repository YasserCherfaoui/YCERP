import { RootState } from "@/app/store";
import { DeskPageHeader } from "@/components/common/desk-page-header";
import { DeskPageShell } from "@/components/common/desk-page-shell";
import AddCompanySaleDialog from "@/components/feature-specific/company-sales/algiers/add-company-sale-dialog";
import CompanySalesTable from "@/components/feature-specific/company-sales/algiers/company-sales-table";
import { useSelector } from "react-redux";

export default function CompanyAlgiersSalesDeskPage({
  onSwitchView,
}: {
  onSwitchView?: () => void;
}) {
  const company = useSelector((state: RootState) => state.company.company);

  return (
    <DeskPageShell className="pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DeskPageHeader
        eyebrow={company?.company_name}
        title="Algiers sales"
        description="Today’s totals, custom ranges, and in-store sale activity."
        backDestination="Sales Menu"
        onSwitchView={onSwitchView}
        actions={<AddCompanySaleDialog />}
      />
      <CompanySalesTable appearance="desk" />
    </DeskPageShell>
  );
}

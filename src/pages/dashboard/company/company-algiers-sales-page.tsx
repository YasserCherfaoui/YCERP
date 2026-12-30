
import CompanySalesAppBar from "@/components/feature-specific/company-sales/algiers/company-sales-app-bar";
import CompanySalesTable from "@/components/feature-specific/company-sales/algiers/company-sales-table";

export default function CompanyAlgiersSalesPage({
  onSwitchView,
}: {
  onSwitchView?: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 p-4">
      <CompanySalesAppBar onSwitchView={onSwitchView} />
      <CompanySalesTable />
    </div>
  );
}

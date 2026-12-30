import { RootState } from "@/app/store";
import { DeskPageHeader } from "@/components/common/desk-page-header";
import { DeskPageShell } from "@/components/common/desk-page-shell";
import CompanyBillsTable from "@/components/feature-specific/company-bills/company-bills-table";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";

export default function CompanyBillsDeskPage({
  onSwitchView,
}: {
  onSwitchView?: () => void;
}) {
  const companyFromStore = useSelector((state: RootState) => state.company.company);
  const userCompany = useSelector((state: RootState) => state.user.company);
  const { pathname } = useLocation();
  const company = pathname.includes("moderator") ? userCompany : companyFromStore;

  return (
    <DeskPageShell className="pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DeskPageHeader
        eyebrow={company?.company_name}
        title="Bills"
        description="Franchise exit bills, with filters for status, date, and bill number."
        backDestination="Menu"
        onSwitchView={onSwitchView}
      />
      <CompanyBillsTable appearance="desk" />
    </DeskPageShell>
  );
}

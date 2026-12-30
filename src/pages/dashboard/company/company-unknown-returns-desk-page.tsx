import { RootState } from "@/app/store";
import { DeskPageHeader } from "@/components/common/desk-page-header";
import { DeskPageShell } from "@/components/common/desk-page-shell";
import AddCompanyUnknownReturnDialog from "@/components/feature-specific/company-unknown-returns/add-company-unknown-return-dialog";
import CompanyUnknownReturnsTable from "@/components/feature-specific/company-unknown-returns/company-unknown-returns-table";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";

export default function CompanyUnknownReturnsDeskPage({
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
        title="Unknown returns"
        description="Record and review returns that are not tied to a known order."
        backDestination="Menu"
        onSwitchView={onSwitchView}
        actions={<AddCompanyUnknownReturnDialog />}
      />
      <CompanyUnknownReturnsTable appearance="desk" />
    </DeskPageShell>
  );
}

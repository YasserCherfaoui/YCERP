import { RootState } from "@/app/store";
import { DeskPageHeader } from "@/components/common/desk-page-header";
import { DeskPageShell } from "@/components/common/desk-page-shell";
import AddFranchiseAdminForm from "@/components/feature-specific/company-franchises/add-franchise-admin-form";
import AddFranchiseForm from "@/components/feature-specific/company-franchises/add-franchise-form";
import CompanyFranchisesTable from "@/components/feature-specific/company-franchises/company-franchises-table";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";

export default function CompanyFranchisesDeskPage({
  onSwitchView,
}: {
  onSwitchView?: () => void;
}) {
  const companyFromStore = useSelector((state: RootState) => state.company.company);
  const userCompany = useSelector((state: RootState) => state.user.company);
  const { pathname } = useLocation();
  const isModerator = pathname.includes("moderator");
  const company = isModerator ? userCompany : companyFromStore;

  return (
    <DeskPageShell className="pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DeskPageHeader
        eyebrow={company?.company_name}
        title="Franchises"
        description="Franchise network, sales insights, and exit-bill preparation."
        backDestination="Menu"
        onSwitchView={onSwitchView}
        actions={
          isModerator ? undefined : (
            <>
              <AddFranchiseAdminForm />
              <AddFranchiseForm />
            </>
          )
        }
      />
      <CompanyFranchisesTable appearance="desk" />
    </DeskPageShell>
  );
}

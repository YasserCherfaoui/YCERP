import { RootState } from "@/app/store";
import { DeskPageHeader } from "@/components/common/desk-page-header";
import { DeskPageShell } from "@/components/common/desk-page-shell";
import IssuesBody from "@/components/feature-specific/company/issues/issues-body";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";

export default function IssuesDeskPage({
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
        title="Issues"
        description="Customer support tickets, split into unsolved and solved."
        backDestination="Menu"
        onSwitchView={onSwitchView}
      />
      <IssuesBody appearance="desk" />
    </DeskPageShell>
  );
}

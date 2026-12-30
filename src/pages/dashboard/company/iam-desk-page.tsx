import { RootState } from "@/app/store";
import { DeskPageHeader } from "@/components/common/desk-page-header";
import { DeskPageShell } from "@/components/common/desk-page-shell";
import AddUserDialog from "@/components/feature-specific/iam/add-user-dialog";
import IamBody from "@/components/feature-specific/iam/iam-body";
import { useSelector } from "react-redux";

export default function IamDeskPage({
  onSwitchView,
}: {
  onSwitchView?: () => void;
}) {
  const company = useSelector((state: RootState) => state.company.company);

  return (
    <DeskPageShell className="pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DeskPageHeader
        eyebrow={company?.company_name}
        title="IAM"
        description="People who can manage this company, and the access they hold."
        backDestination="Menu"
        onSwitchView={onSwitchView}
        actions={<AddUserDialog />}
      />
      <IamBody appearance="desk" />
    </DeskPageShell>
  );
}

import IamAppBar from "@/components/feature-specific/iam/iam-app-bar";
import IamBody from "@/components/feature-specific/iam/iam-body";

export default function IamPage({
  onSwitchView,
}: {
  onSwitchView?: () => void;
}) {
  return (
    <div className="p-4">
      <IamAppBar onSwitchView={onSwitchView} />
      <IamBody />
    </div>
  );
}

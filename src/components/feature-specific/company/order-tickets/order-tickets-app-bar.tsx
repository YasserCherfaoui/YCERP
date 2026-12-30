import AppBarBackButton from "@/components/common/app-bar-back-button";
import { UiModeToggleButton } from "@/components/common/ui-mode-toggle-button";

export default function OrderTicketsAppBar({
  onSwitchView,
}: {
  onSwitchView?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
      <div className="flex items-center gap-4">
        <AppBarBackButton destination="Menu" />
        <h1 className="text-2xl font-bold">Order Tickets</h1>
      </div>
      <UiModeToggleButton mode="legacy" onSwitchView={onSwitchView} />
    </div>
  );
}

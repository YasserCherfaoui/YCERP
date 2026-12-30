import { UiModeSwitchPage } from "@/components/common/ui-mode-switch-page";
import CompanyControlPanelDeskPage from "./company-control-panel-desk-page";
import CompanyControlPanelPage from "./company-control-panel-page";

export default function CompanyControlPanelSwitchPage() {
  return (
    <UiModeSwitchPage
      storageKey="company-control-panel-ui-mode"
      LegacyPage={CompanyControlPanelPage}
      DeskPage={CompanyControlPanelDeskPage}
    />
  );
}

import { UiModeSwitchPage } from "@/components/common/ui-mode-switch-page";
import CompanySettingsDeskPage from "./company-settings-desk-page";
import CompanySettingsPage from "./company-settings-page";

export default function CompanySettingsSwitchPage() {
  return (
    <UiModeSwitchPage
      storageKey="company-settings-ui-mode"
      LegacyPage={CompanySettingsPage}
      DeskPage={CompanySettingsDeskPage}
    />
  );
}

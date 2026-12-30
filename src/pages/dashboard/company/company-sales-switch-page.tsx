import { UiModeSwitchPage } from "@/components/common/ui-mode-switch-page";
import CompanySalesMenuDeskPage from "./company-sales-menu-desk-page";
import CompanySalesMenuPage from "./company-sales-menu-page";

export default function CompanySalesSwitchPage() {
  return (
    <UiModeSwitchPage
      storageKey="company-sales-menu-ui-mode"
      LegacyPage={CompanySalesMenuPage}
      DeskPage={CompanySalesMenuDeskPage}
    />
  );
}

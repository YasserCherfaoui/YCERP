import { UiModeSwitchPage } from "@/components/common/ui-mode-switch-page";
import CompanyUnknownReturnsDeskPage from "./company-unknown-returns-desk-page";
import CompanyUnknownReturnsPage from "./company-unknown-returns-page";

export default function CompanyUnknownReturnsSwitchPage() {
  return (
    <UiModeSwitchPage
      storageKey="company-unknown-returns-ui-mode"
      LegacyPage={CompanyUnknownReturnsPage}
      DeskPage={CompanyUnknownReturnsDeskPage}
    />
  );
}

import { UiModeSwitchPage } from "@/components/common/ui-mode-switch-page";
import CompanyBillsDeskPage from "./company-bills-desk-page";
import CompanyBillsPage from "./company-bills-page";

export default function CompanyBillsSwitchPage() {
  return (
    <UiModeSwitchPage
      storageKey="company-bills-ui-mode"
      LegacyPage={CompanyBillsPage}
      DeskPage={CompanyBillsDeskPage}
    />
  );
}

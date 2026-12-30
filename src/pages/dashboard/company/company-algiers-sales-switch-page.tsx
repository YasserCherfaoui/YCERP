import { UiModeSwitchPage } from "@/components/common/ui-mode-switch-page";
import CompanyAlgiersSalesDeskPage from "./company-algiers-sales-desk-page";
import CompanyAlgiersSalesPage from "./company-algiers-sales-page";

export default function CompanyAlgiersSalesSwitchPage() {
  return (
    <UiModeSwitchPage
      storageKey="company-algiers-sales-ui-mode"
      LegacyPage={CompanyAlgiersSalesPage}
      DeskPage={CompanyAlgiersSalesDeskPage}
    />
  );
}

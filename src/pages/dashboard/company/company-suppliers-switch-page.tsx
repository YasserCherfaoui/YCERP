import { UiModeSwitchPage } from "@/components/common/ui-mode-switch-page";
import CompanySuppliersDeskPage from "./company-suppliers-desk-page";
import CompanySuppliersPage from "./company-suppliers-page";

export default function CompanySuppliersSwitchPage() {
  return (
    <UiModeSwitchPage
      storageKey="company-suppliers-ui-mode"
      LegacyPage={CompanySuppliersPage}
      DeskPage={CompanySuppliersDeskPage}
    />
  );
}

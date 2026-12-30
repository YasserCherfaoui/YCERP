import { UiModeSwitchPage } from "@/components/common/ui-mode-switch-page";
import CompanySupplierDeskPage from "./company-supplier-desk-page";
import CompanySupplierPage from "./company-supplier-page";

export default function CompanySupplierSwitchPage() {
  return (
    <UiModeSwitchPage
      storageKey="company-suppliers-ui-mode"
      LegacyPage={CompanySupplierPage}
      DeskPage={CompanySupplierDeskPage}
    />
  );
}

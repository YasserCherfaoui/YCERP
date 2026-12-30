import { UiModeSwitchPage } from "@/components/common/ui-mode-switch-page";
import CompanySalesDeskPage from "./company-sales-desk-page";
import CompanySalesPage from "./company-sales-page";

export default function CompanySalesWarehouseSwitchPage() {
  return (
    <UiModeSwitchPage
      storageKey="company-warehouse-sales-ui-mode"
      LegacyPage={CompanySalesPage}
      DeskPage={CompanySalesDeskPage}
    />
  );
}

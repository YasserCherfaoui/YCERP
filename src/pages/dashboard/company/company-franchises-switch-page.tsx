import { UiModeSwitchPage } from "@/components/common/ui-mode-switch-page";
import CompanyFranchisesDeskPage from "./company-franchises-desk-page";
import CompanyFranchisesPage from "./company-franchises-page";

export default function CompanyFranchisesSwitchPage() {
  return (
    <UiModeSwitchPage
      storageKey="company-franchises-ui-mode"
      LegacyPage={CompanyFranchisesPage}
      DeskPage={CompanyFranchisesDeskPage}
    />
  );
}

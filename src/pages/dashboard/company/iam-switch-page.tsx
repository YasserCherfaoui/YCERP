import { UiModeSwitchPage } from "@/components/common/ui-mode-switch-page";
import IamDeskPage from "./iam-desk-page";
import IamPage from "./iam-page";

export default function IamSwitchPage() {
  return (
    <UiModeSwitchPage
      storageKey="company-iam-ui-mode"
      LegacyPage={IamPage}
      DeskPage={IamDeskPage}
    />
  );
}

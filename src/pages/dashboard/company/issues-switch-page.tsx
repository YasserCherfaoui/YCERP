import { UiModeSwitchPage } from "@/components/common/ui-mode-switch-page";
import IssuesDeskPage from "./issues-desk-page";
import IssuesPage from "./issues-page";

export default function IssuesSwitchPage() {
  return (
    <UiModeSwitchPage
      storageKey="company-issues-ui-mode"
      LegacyPage={IssuesPage}
      DeskPage={IssuesDeskPage}
    />
  );
}

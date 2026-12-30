import { useUiMode } from "@/hooks/use-ui-mode";
import type { ComponentType } from "react";

export type UiModeViewProps = {
  onSwitchView?: () => void;
};

export function UiModeSwitchPage({
  storageKey,
  LegacyPage,
  DeskPage,
}: {
  storageKey: string;
  LegacyPage: ComponentType<UiModeViewProps>;
  DeskPage: ComponentType<UiModeViewProps>;
}) {
  const { mode, toggleMode } = useUiMode(storageKey);

  if (mode === "legacy") {
    return <LegacyPage onSwitchView={toggleMode} />;
  }

  return <DeskPage onSwitchView={toggleMode} />;
}

import { DeskPageHeader } from "@/components/common/desk-page-header";
import { DeskPageShell } from "@/components/common/desk-page-shell";
import { HideLegacyPageChrome } from "@/components/common/hide-legacy-page-chrome";
import { UiModeToggleButton } from "@/components/common/ui-mode-toggle-button";
import {
  UiModeSwitchPage,
  type UiModeViewProps,
} from "@/components/common/ui-mode-switch-page";
import { EmbeddedDeskContext } from "@/hooks/use-embedded-desk";
import type { ComponentType, ReactNode } from "react";

export type PageUiModeSwitchOptions = {
  storageKey: string;
  title: string;
  description?: ReactNode;
  backDestination?: string;
  alreadyModern?: boolean;
};

function LegacyModeBar({ onSwitchView }: UiModeViewProps) {
  return (
    <div className="sticky top-0 z-30 flex justify-end border-b border-border/60 bg-background/90 px-4 py-2 backdrop-blur">
      <UiModeToggleButton mode="legacy" onSwitchView={onSwitchView} />
    </div>
  );
}

export function createPageUiModeSwitch(
  Page: ComponentType<Record<string, never>> | ComponentType<any>,
  options: PageUiModeSwitchOptions,
) {
  function LegacyPage({ onSwitchView }: UiModeViewProps) {
    return (
      <div className="flex min-h-full flex-col">
        <LegacyModeBar onSwitchView={onSwitchView} />
        <Page />
      </div>
    );
  }

  function DeskPage({ onSwitchView }: UiModeViewProps) {
    if (options.alreadyModern) {
      return (
        <div className="flex min-h-full flex-col">
          <div className="relative z-20 flex justify-end px-4 pt-3 sm:px-6">
            <UiModeToggleButton mode="desk" onSwitchView={onSwitchView} />
          </div>
          <Page />
        </div>
      );
    }

    return (
      <EmbeddedDeskContext.Provider value={true}>
        <DeskPageShell className="pb-[max(2rem,env(safe-area-inset-bottom))]">
          <DeskPageHeader
            title={options.title}
            description={options.description}
            backDestination={options.backDestination ?? "Menu"}
            onSwitchView={onSwitchView}
          />
          <HideLegacyPageChrome>
            <Page />
          </HideLegacyPageChrome>
        </DeskPageShell>
      </EmbeddedDeskContext.Provider>
    );
  }

  return function PageUiModeSwitchPage() {
    return (
      <UiModeSwitchPage
        storageKey={options.storageKey}
        LegacyPage={LegacyPage}
        DeskPage={DeskPage}
      />
    );
  };
}

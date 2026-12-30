import AppBarBackButton from "@/components/common/app-bar-back-button";
import { UiModeToggleButton } from "@/components/common/ui-mode-toggle-button";
import type { ReactNode } from "react";

export function DeskPageHeader({
  eyebrow,
  title,
  description,
  backDestination = "Menu",
  onSwitchView,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  backDestination?: string;
  onSwitchView?: () => void;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <AppBarBackButton destination={backDestination} />
        <div className="min-w-0 space-y-1">
          {eyebrow ? (
            <p className="truncate text-xs font-medium text-muted-foreground">{eyebrow}</p>
          ) : null}
          <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          {description ? (
            <div className="text-sm text-muted-foreground">{description}</div>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <UiModeToggleButton mode="desk" onSwitchView={onSwitchView} />
        {actions}
      </div>
    </header>
  );
}

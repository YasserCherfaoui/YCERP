import { UiModeToggleButton } from "@/components/common/ui-mode-toggle-button";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";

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
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const lastLocation = pathname.substring(0, pathname.lastIndexOf("/"));

  return (
    <header className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          className="shrink-0 bg-background"
          onClick={() => navigate(lastLocation)}
        >
          <ArrowLeft />
          <span className="sm:hidden">Back</span>
          <span className="hidden sm:inline">Back to {backDestination}</span>
        </Button>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <UiModeToggleButton mode="desk" onSwitchView={onSwitchView} />
          {actions}
        </div>
      </div>
      <div className="min-w-0 space-y-1">
        {eyebrow ? (
          <p className="truncate text-xs font-medium text-muted-foreground">{eyebrow}</p>
        ) : null}
        <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {description ? (
          <div className="text-sm text-muted-foreground">{description}</div>
        ) : null}
      </div>
    </header>
  );
}

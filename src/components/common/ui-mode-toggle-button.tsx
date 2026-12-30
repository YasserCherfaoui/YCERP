import { Button } from "@/components/ui/button";

export function UiModeToggleButton({
  mode,
  onSwitchView,
}: {
  mode: "desk" | "legacy";
  onSwitchView?: () => void;
}) {
  if (!onSwitchView) return null;

  return (
    <Button
      type="button"
      variant="outline"
      className={mode === "desk" ? "bg-background" : undefined}
      onClick={onSwitchView}
    >
      {mode === "desk" ? "Legacy view" : "Modern view"}
    </Button>
  );
}

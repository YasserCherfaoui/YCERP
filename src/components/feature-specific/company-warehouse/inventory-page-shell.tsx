import { liquidGlass } from "@/components/feature-specific/crm/crm-theme";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function InventoryPageShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate min-h-[calc(100dvh-3.5rem)] overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-16 top-8 h-72 w-72 rounded-full bg-sky-400/35 blur-3xl dark:bg-sky-500/25" />
        <div className="absolute right-0 top-32 h-80 w-80 rounded-full bg-rose-400/30 blur-3xl dark:bg-rose-500/20" />
        <div className="absolute bottom-10 left-1/3 h-72 w-72 rounded-full bg-violet-400/25 blur-3xl dark:bg-violet-500/20" />
      </div>
      <div className="relative mx-auto flex max-w-[1600px] flex-col gap-6 px-4 py-5 pb-24 sm:px-6 lg:px-8">
        {children}
      </div>
    </div>
  );
}

export const glassDialogContent = cn(
  "flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:p-0",
  liquidGlass,
  "bg-white/85 dark:bg-slate-950/85"
);

export const glassDialogHeaderBase =
  "shrink-0 space-y-3 border-b border-white/40 bg-gradient-to-r px-5 py-4 pr-12 text-left dark:border-white/10";

export const glassDialogFooter =
  "shrink-0 gap-2 border-t border-white/40 bg-white/30 px-5 py-3 dark:border-white/10 dark:bg-white/[0.03] sm:space-x-0";

export const glassSurface =
  "rounded-xl border border-white/50 bg-white/55 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-white/[0.04]";

export const glassInput =
  "bg-white/70 backdrop-blur-md hover:bg-white/80 dark:bg-white/10 dark:hover:bg-white/15";

export function DialogIconTile({
  gradient,
  children,
}: {
  gradient: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md",
        gradient
      )}
    >
      {children}
    </span>
  );
}

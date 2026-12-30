import CrmBackdrop from "@/components/feature-specific/crm/crm-backdrop";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function DeskPageShell({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="relative isolate min-h-full overflow-x-hidden">
      <CrmBackdrop />
      <div
        className={cn(
          "relative mx-auto flex max-w-[1600px] flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8",
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}

import { RootState } from "@/app/store";
import { DeskPageHeader } from "@/components/common/desk-page-header";
import { DeskPageShell } from "@/components/common/desk-page-shell";
import { liquidGlass, tile } from "@/components/feature-specific/crm/crm-theme";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Building, Store } from "lucide-react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

const salesChannels = [
  {
    label: "Algiers",
    description: "In-store sales, returns, and exchanges.",
    icon: Store,
    href: "algiers",
    colors: tile.sky,
  },
  {
    label: "Warehouse",
    description: "Warehouse sales, returns, and exchanges.",
    icon: Building,
    href: "warehouse",
    colors: tile.indigo,
  },
];

export default function CompanySalesMenuDeskPage({
  onSwitchView,
}: {
  onSwitchView?: () => void;
}) {
  const navigate = useNavigate();
  const company = useSelector((state: RootState) => state.company.company);

  return (
    <DeskPageShell className="pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DeskPageHeader
        eyebrow={company?.company_name}
        title="Sales"
        description="Choose a sales channel to review totals and activity."
        backDestination="Menu"
        onSwitchView={onSwitchView}
      />

      <Card className={cn("overflow-hidden", liquidGlass)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Sales channels</CardTitle>
          <CardDescription>Open Algiers or warehouse sales for this company.</CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {salesChannels.map((channel) => {
              const Icon = channel.icon;
              return (
                <button
                  key={channel.href}
                  type="button"
                  onClick={() => navigate(channel.href)}
                  className={cn(
                    "flex min-h-40 cursor-pointer flex-col items-start justify-between rounded-2xl border p-5 text-left shadow-sm backdrop-blur-md",
                    "motion-safe:transition motion-safe:duration-200 hover:shadow-md active:scale-[0.99]",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    channel.colors.surface,
                    "hover:brightness-[1.04] dark:hover:brightness-110"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-12 items-center justify-center rounded-xl",
                      channel.colors.icon
                    )}
                  >
                    <Icon className="size-6" />
                  </span>
                  <span className="space-y-1">
                    <span className="block text-xl font-semibold tracking-tight">{channel.label}</span>
                    <span className="block text-sm text-current/70">{channel.description}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </DeskPageShell>
  );
}

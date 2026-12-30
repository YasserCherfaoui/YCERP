import { RootState } from "@/app/store";
import { DeskPageShell } from "@/components/common/desk-page-shell";
import { UiModeToggleButton } from "@/components/common/ui-mode-toggle-button";
import { SendWhatsAppDialog } from "@/components/feature-specific/admin/send-whatsapp-dialog";
import {
  getCompanyControlPanelMenu,
  type ControlPanelMenuItem,
} from "@/components/feature-specific/company/company-control-panel-menu";
import { liquidGlass, tile, type TileColor } from "@/components/feature-specific/crm/crm-theme";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ArrowLeft, Settings } from "lucide-react";
import { useState } from "react";
import { useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";

const SECTION_TONES: TileColor[] = ["indigo", "sky", "amber", "emerald", "violet", "rose"];

function DeskMenuTile({
  item,
  colors,
}: {
  item: ControlPanelMenuItem;
  colors: (typeof tile)[TileColor];
}) {
  const navigate = useNavigate();

  const handleClick = () => {
    if (item.onClick) {
      item.onClick();
      return;
    }
    if (item.href) {
      navigate(item.href);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 text-left shadow-sm backdrop-blur-md",
        "motion-safe:transition motion-safe:duration-200 hover:shadow-md active:scale-[0.98]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        colors.surface,
        "hover:brightness-[1.04] dark:hover:brightness-110"
      )}
    >
      <span
        className={cn(
          "relative flex size-9 shrink-0 items-center justify-center rounded-lg [&_svg]:size-4",
          colors.icon
        )}
      >
        <item.icon className="size-4" />
      </span>
      <span className="min-w-0 truncate text-sm font-medium">{item.label}</span>
    </button>
  );
}

function ControlPanelBackButton() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const lastLocation = pathname.substring(0, pathname.lastIndexOf("/"));

  return (
    <Button
      type="button"
      variant="outline"
      className="shrink-0 bg-background"
      onClick={() => navigate(lastLocation)}
    >
      <ArrowLeft />
      <span className="sm:hidden">Back</span>
      <span className="hidden sm:inline">Back to Companies</span>
    </Button>
  );
}

export default function CompanyControlPanelDeskPage({
  onSwitchView,
}: {
  onSwitchView?: () => void;
}) {
  const company = useSelector((state: RootState) => state.company.company);
  const isSuperAdmin = useSelector((state: RootState) => state.auth.user?.is_super_admin === true);
  const [whatsappDialogOpen, setWhatsappDialogOpen] = useState(false);

  if (!company) {
    return null;
  }

  const menuSections = getCompanyControlPanelMenu({
    companyId: company.ID,
    isSuperAdmin,
    onSendWhatsApp: () => setWhatsappDialogOpen(true),
  });

  return (
    <>
      <SendWhatsAppDialog open={whatsappDialogOpen} onOpenChange={setWhatsappDialogOpen} />
      <DeskPageShell className="pb-[max(2rem,env(safe-area-inset-bottom))]">
        <header className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ControlPanelBackButton />
            <div className="flex flex-wrap items-center justify-end gap-2">
              <UiModeToggleButton mode="desk" onSwitchView={onSwitchView} />
              <Button type="button" variant="outline" className="bg-background" asChild>
                <Link to={`/company/${company.ID}/settings`}>
                  <Settings />
                  Settings
                </Link>
              </Button>
            </div>
          </div>

          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <div
              className={cn(
                "flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl text-lg font-semibold sm:size-14 sm:text-xl",
                tile.indigo.icon
              )}
            >
              {company.logo ? (
                <img src={company.logo} alt="" className="size-full object-cover" />
              ) : (
                company.company_name.charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">Control panel</p>
              <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">
                {company.company_name}
              </h1>
              <p className="truncate text-sm text-muted-foreground">
                {company.address || "Inventory, franchises, orders, and support for this company."}
              </p>
            </div>
          </div>
        </header>

        {menuSections.map((section, index) => {
          const colors = tile[SECTION_TONES[index % SECTION_TONES.length]];
          return (
            <Card key={section.title} className={cn("overflow-hidden", liquidGlass)}>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <span className={cn("flex size-9 items-center justify-center rounded-lg", colors.icon)}>
                    <span className="text-xs font-semibold tabular-nums">{section.items.length}</span>
                  </span>
                  <div>
                    <CardTitle className="text-base">{section.title}</CardTitle>
                    <CardDescription>Open a workspace for this company.</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {section.items.map((item) => (
                    <DeskMenuTile key={item.label} item={item} colors={colors} />
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </DeskPageShell>
    </>
  );
}

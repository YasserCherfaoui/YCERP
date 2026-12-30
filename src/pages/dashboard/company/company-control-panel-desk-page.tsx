import { RootState } from "@/app/store";
import { DeskPageHeader } from "@/components/common/desk-page-header";
import { DeskPageShell } from "@/components/common/desk-page-shell";
import WideButton from "@/components/common/wide-button";
import { SendWhatsAppDialog } from "@/components/feature-specific/admin/send-whatsapp-dialog";
import CompanyTile from "@/components/feature-specific/company/company-tile";
import { getCompanyControlPanelMenu } from "@/components/feature-specific/company/company-control-panel-menu";
import { liquidGlass, tile, type TileColor } from "@/components/feature-specific/crm/crm-theme";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useSelector } from "react-redux";

const SECTION_TONES: TileColor[] = ["indigo", "sky", "amber", "emerald", "violet", "rose"];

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
        <DeskPageHeader
          eyebrow={company.company_name}
          title="Control panel"
          description="Inventory, franchises, orders, and support for this company."
          backDestination="Companies"
          onSwitchView={onSwitchView}
        />

        <Card className={liquidGlass}>
          <CardContent className="p-4 sm:p-6">
            <CompanyTile company={company} />
          </CardContent>
        </Card>

        {menuSections.map((section, index) => {
          const colors = tile[SECTION_TONES[index % SECTION_TONES.length]];
          return (
            <Card key={section.title} className={liquidGlass}>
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
              <CardContent>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                  {section.items.map((item) => (
                    <WideButton key={item.label} item={item} appearance="desk" />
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

import { RootState } from "@/app/store";
import AppBarBackButton from "@/components/common/app-bar-back-button";
import { UiModeToggleButton } from "@/components/common/ui-mode-toggle-button";
import WideButton from "@/components/common/wide-button";
import { SendWhatsAppDialog } from "@/components/feature-specific/admin/send-whatsapp-dialog";
import CompanyTile from "@/components/feature-specific/company/company-tile";
import { getCompanyControlPanelMenu } from "@/components/feature-specific/company/company-control-panel-menu";
import { useState } from "react";
import { useSelector } from "react-redux";

export default function CompanyControlPanelPage({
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
      <main className="mx-auto w-full max-w-5xl px-3 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-6">
        <div className="mb-6 flex items-start justify-between gap-3 sm:mb-8">
          <AppBarBackButton destination="Companies" />
          <UiModeToggleButton mode="legacy" onSwitchView={onSwitchView} />
        </div>

        <div className="flex flex-col gap-6 sm:gap-8">
          <header className="flex flex-col items-start gap-2">
            <CompanyTile company={company} />
            <p className="max-w-xl text-sm text-muted-foreground">
              Inventory, franchises, orders, and support for this company.
            </p>
          </header>

          {menuSections.map((section) => (
            <section key={section.title} className="space-y-2 sm:space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {section.title}
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                {section.items.map((item) => (
                  <WideButton key={item.label} item={item} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    </>
  );
}

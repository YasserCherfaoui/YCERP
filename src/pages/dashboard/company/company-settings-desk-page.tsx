import { RootState } from "@/app/store";
import { DeskPageHeader } from "@/components/common/desk-page-header";
import { DeskPageShell } from "@/components/common/desk-page-shell";
import CompanyProfileSettings from "@/components/feature-specific/company/company-profile-settings";
import CompanySettingsShortcuts from "@/components/feature-specific/company/company-settings-shortcuts";
import VipFranchiseOfferSettings from "@/components/feature-specific/company/vip-franchise-offer-settings";
import FidelityProgramSettings from "@/components/feature-specific/fidelity/fidelity-program-settings";
import { useSelector } from "react-redux";

export default function CompanySettingsDeskPage({
  onSwitchView,
}: {
  onSwitchView?: () => void;
}) {
  const company = useSelector((state: RootState) => state.company.company);

  if (!company) {
    return null;
  }

  return (
    <DeskPageShell className="pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DeskPageHeader
        eyebrow={company.company_name}
        title="Company settings"
        description="Profile, franchise pricing rules, and shortcuts to alerts, messaging, and access."
        backDestination="control panel"
        onSwitchView={onSwitchView}
      />
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-10">
        <section className="flex flex-col gap-2" aria-labelledby="desk-company-profile-heading">
          <h2 id="desk-company-profile-heading" className="text-lg font-semibold text-foreground">
            Profile
          </h2>
          <CompanyProfileSettings appearance="desk" />
        </section>

        <section className="flex flex-col gap-2" aria-labelledby="desk-vip-franchise-heading">
          <h2 id="desk-vip-franchise-heading" className="text-lg font-semibold text-foreground">
            VIP franchises
          </h2>
          <VipFranchiseOfferSettings appearance="desk" />
        </section>

        <section className="flex flex-col gap-2" aria-labelledby="desk-fidelity-heading">
          <h2 id="desk-fidelity-heading" className="text-lg font-semibold text-foreground">
            Fidelity points
          </h2>
          <FidelityProgramSettings companyId={company.ID} appearance="desk" />
        </section>

        <section className="flex flex-col gap-2" aria-labelledby="desk-shortcuts-heading">
          <h2 id="desk-shortcuts-heading" className="text-lg font-semibold text-foreground">
            Integrations &amp; workspace
          </h2>
          <CompanySettingsShortcuts companyId={company.ID} appearance="desk" />
        </section>
      </div>
    </DeskPageShell>
  );
}

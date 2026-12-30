import { RootState } from "@/app/store";
import { DeskPageHeader } from "@/components/common/desk-page-header";
import { DeskPageShell } from "@/components/common/desk-page-shell";
import AddSupplierDialog from "@/components/feature-specific/company-suppliers/add-supplier-dialog";
import CompanySuppliersBody from "@/components/feature-specific/company-suppliers/company-suppliers-body";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";

export default function CompanySuppliersDeskPage({
  onSwitchView,
}: {
  onSwitchView?: () => void;
}) {
  const companyFromStore = useSelector((state: RootState) => state.company.company);
  const userCompany = useSelector((state: RootState) => state.user.company);
  const { pathname } = useLocation();
  const company = pathname.includes("moderator") ? userCompany : companyFromStore;

  return (
    <DeskPageShell className="pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DeskPageHeader
        eyebrow={company?.company_name}
        title="Suppliers"
        description="Supplier records, entry bills, and supplier details."
        backDestination="Menu"
        onSwitchView={onSwitchView}
        actions={<AddSupplierDialog />}
      />
      <CompanySuppliersBody appearance="desk" />
    </DeskPageShell>
  );
}

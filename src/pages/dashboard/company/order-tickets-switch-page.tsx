import { UiModeSwitchPage } from "@/components/common/ui-mode-switch-page";
import OrderTicketsDeskPage from "./order-tickets-desk-page";
import OrderTicketsPage from "./order-tickets-page";

export default function OrderTicketsSwitchPage() {
  return (
    <UiModeSwitchPage
      storageKey="company-order-tickets-ui-mode"
      LegacyPage={OrderTicketsPage}
      DeskPage={OrderTicketsDeskPage}
    />
  );
}

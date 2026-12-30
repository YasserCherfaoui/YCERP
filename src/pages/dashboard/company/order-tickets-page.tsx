import { OrderTicketsBody } from "@/components/feature-specific/company/order-tickets";
import OrderTicketsAppBar from "@/components/feature-specific/company/order-tickets/order-tickets-app-bar";

export default function OrderTicketsPage({
  onSwitchView,
}: {
  onSwitchView?: () => void;
}) {
  return (
    <div className="p-6">
      <OrderTicketsAppBar onSwitchView={onSwitchView} />
      <OrderTicketsBody />
    </div>
  );
}

import IssuesIcon from "@/components/feature-specific/company/issues/issues-icon";
import OrderTicketsIcon from "@/components/feature-specific/company/order-tickets/order-tickets-icon";
import {
  AlertTriangle,
  Apple,
  ArrowLeftRight,
  Bell,
  ChartNoAxesCombined,
  ChartPie,
  ClipboardCheck,
  Contact,
  FileCheck,
  Handshake,
  List,
  MapPinned,
  MessageSquare,
  Package,
  PackageCheck,
  PackageX,
  ReceiptText,
  RotateCcw,
  ScanLine,
  Settings2,
  ShoppingCart,
  Sparkles,
  Store,
  Truck,
  Undo2,
  UserCog,
  Users,
  Warehouse,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ComponentType } from "react";

export type ControlPanelMenuItem = {
  label: string;
  icon: LucideIcon | ComponentType<{ className?: string }>;
  href?: string;
  onClick?: () => void;
};

export type ControlPanelMenuSection = {
  title: string;
  items: ControlPanelMenuItem[];
};

export function getCompanyControlPanelMenu({
  companyId,
  isSuperAdmin,
  onSendWhatsApp,
}: {
  companyId: number;
  isSuperAdmin: boolean;
  onSendWhatsApp: () => void;
}): ControlPanelMenuSection[] {
  return [
    {
      title: "Operations",
      items: [
        { label: "Sales", icon: ShoppingCart, href: "sales" },
        { label: "Inventory", icon: Warehouse, href: "warehouse" },
        { label: "Bills", icon: ReceiptText, href: "bills" },
        { label: "Products", icon: Apple, href: "products" },
        { label: "Orders", icon: Package, href: "orders" },
        { label: "Packing check", icon: ScanLine, href: "packing-check" },
        { label: "Suppliers", icon: Handshake, href: "suppliers" },
      ],
    },
    {
      title: "Network",
      items: [
        { label: "Franchises", icon: Store, href: "franchises" },
        { label: "Franchise fulfillment", icon: PackageCheck, href: "franchise-fulfillment" },
        { label: "Pickup requests", icon: Truck, href: "pickup-requests" },
        { label: "Affiliates", icon: Users, href: "affiliates" },
        {
          label: "Affiliate applications",
          icon: FileCheck,
          href: `/company/${companyId}/affiliate-applications`,
        },
        { label: "Customers", icon: Contact, href: "crm/customers" },
      ],
    },
    {
      title: "Stock",
      items: [
        { label: "Missing variants", icon: AlertTriangle, href: "missing-variants" },
        { label: "Stock reconciliation", icon: ClipboardCheck, href: "stock-reconciliation" },
        { label: "Stock alerts", icon: Bell, href: "stock-alerts" },
        { label: "Unknown returns", icon: Undo2, href: "unknown-returns" },
        { label: "Broken items transfers", icon: PackageX, href: "broken-items-transfers" },
        { label: "Stock movements", icon: ArrowLeftRight, href: "stock-movements" },
        { label: "Declared quantities", icon: RotateCcw, href: "broken-items-declarations" },
      ],
    },
    {
      title: "Delivery & web",
      items: [
        { label: "Delivery", icon: MapPinned, href: "delivery" },
        { label: "Web order refund", icon: RotateCcw, href: "woo-refund" },
        { label: "Web order line items", icon: List, href: "woo-line-items" },
      ],
    },
    {
      title: "Finance",
      items: [
        { label: "Expenses", icon: ReceiptText, href: "expenses" },
        { label: "Statistics", icon: ChartPie, href: "statistics" },
        { label: "Inventory analytics", icon: ChartNoAxesCombined, href: "inventory-analytics" },
        ...(isSuperAdmin
          ? [{ label: "Ads Intelligence", icon: Sparkles, href: "ads-intelligence" }]
          : []),
      ],
    },
    {
      title: "Support & admin",
      items: [
        { label: "Issues", icon: IssuesIcon, href: "issues" },
        { label: "Order tickets", icon: OrderTicketsIcon, href: "order-tickets" },
        { label: "IAM", icon: UserCog, href: "iam" },
        { label: "Quick actions", icon: Zap, href: "/quick-actions" },
        {
          label: "Send WhatsApp",
          icon: MessageSquare,
          onClick: onSendWhatsApp,
        },
        { label: "WhatsApp settings", icon: Settings2, href: "whatsapp-settings" },
      ],
    },
  ];
}

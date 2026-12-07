import { useState } from "react";
import CompanyOrdersDeskPage from "./company-orders-desk-page";
import CompanyOrdersPage from "./company-orders-page";

const STORAGE_KEY = "orders-ui-mode";
type OrdersUIMode = "desk" | "legacy";

function readInitialMode(): OrdersUIMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "legacy" || saved === "desk") {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return "desk";
}

export default function CompanyOrdersSwitchPage() {
  const [mode, setMode] = useState<OrdersUIMode>(readInitialMode);

  const toggleMode = () => {
    setMode((prev) => {
      const next: OrdersUIMode = prev === "desk" ? "legacy" : "desk";
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  if (mode === "legacy") {
    return <CompanyOrdersPage onSwitchView={toggleMode} />;
  }

  return <CompanyOrdersDeskPage onSwitchView={toggleMode} />;
}

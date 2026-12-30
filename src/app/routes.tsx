import AffiliatePrivateRoute from "@/components/feature-specific/affiliate/affiliate-private-route";
import { AffiliateProRoute } from "@/components/feature-specific/affiliate/affiliate-pro-route";
import AffiliatePublicRoute from "@/components/feature-specific/affiliate/affiliate-public-route";
import DeliveryPrivateRoute from "@/components/feature-specific/delivery-employee/delivery-private-route";
import DeliveryPublicRoute from "@/components/feature-specific/delivery-employee/delivery-public-route";
import FranchisePrivateRoute from "@/components/feature-specific/franchise-private-route";
import FranchisePublicRoute from "@/components/feature-specific/franchise-public-route";
import UserPrivateRoute from "@/components/feature-specific/moderator/user-private-route";
import UserPublicRoute from "@/components/feature-specific/moderator/user-public-route";
import PrivateRoute from "@/components/feature-specific/private-route";
import PublicRoute from "@/components/feature-specific/public-route";
import SuperFranchiseRoute from "@/components/feature-specific/super-franchise-route";
import { AffiliateDashboardLayout } from "@/layouts/affiliate-layout";
import CompanyLayout from "@/layouts/company-layout";
import DashboardLayout from "@/layouts/dashboard-layout";
import MainLayout from "@/layouts/main-layout";
import { AffiliateForgotPasswordPage } from "@/pages/affiliate/auth/affiliate-forgot-password-page";
import { AffiliateLoginPage } from "@/pages/affiliate/auth/affiliate-login-page";
import { AffiliateRegisterPage } from "@/pages/affiliate/auth/affiliate-register-page";
import LoginPage from "@/pages/auth/login-page";
import RegisterPage from "@/pages/auth/register-page";
import CompanyAlgiersSalesSwitchPage from "@/pages/dashboard/company/company-algiers-sales-switch-page";
import CompanyBillsSwitchPage from "@/pages/dashboard/company/company-bills-switch-page";
import CompanyControlPanelSwitchPage from "@/pages/dashboard/company/company-control-panel-switch-page";
import CompanySettingsSwitchPage from "@/pages/dashboard/company/company-settings-switch-page";
import CompanyFranchisesSwitchPage from "@/pages/dashboard/company/company-franchises-switch-page";
import CompanyOrdersSwitchPage from "@/pages/dashboard/company/company-orders-switch-page";
import CompanySalesSwitchPage from "@/pages/dashboard/company/company-sales-switch-page";
import CompanySalesWarehouseSwitchPage from "@/pages/dashboard/company/company-sales-warehouse-switch-page";
import CompanySupplierSwitchPage from "@/pages/dashboard/company/company-supplier-switch-page";
import CompanySuppliersSwitchPage from "@/pages/dashboard/company/company-suppliers-switch-page";
import CompanyUnknownReturnsSwitchPage from "@/pages/dashboard/company/company-unknown-returns-switch-page";
import IamSwitchPage from "@/pages/dashboard/company/iam-switch-page";
import IssuesSwitchPage from "@/pages/dashboard/company/issues-switch-page";
import OrderTicketsSwitchPage from "@/pages/dashboard/company/order-tickets-switch-page";
import DeliveryLoginPage from "@/pages/delivery/delivery-login-page";
import FeaturesPage from "@/pages/features";
import FranchiseLoginPage from "@/pages/franchise/auth/franchise-login-page";
import HomePage from "@/pages/home-page";
import UserLoginPage from "@/pages/moderator/auth/login-page";
import ModFranchiseRoute from "@/pages/moderator/mod-franchise-route";
import NotFoundPage from "@/pages/not-found-page";
import { Navigate, Route, Routes } from "react-router-dom";
import {
  AdsIntelligencePage,
  AdvertisingPage,
  AffiliateCommissionsPage,
  AffiliateDashboardPage,
  AffiliateMyLinksPage,
  AffiliateOrdersPage,
  AffiliatePaymentsPage,
  AffiliateSettingsPage,
  BoxingPage,
  ChargesPage,
  CompanyAffiliateApplicationsPage,
  CompanyAffiliateDetailsPage,
  CompanyAffiliatesPage,
  CompanyBrokenItemsDeclarationsPage,
  CompanyBrokenItemsTransfersPage,
  CompanyFranchiseBillsPage,
  CompanyFranchiseFulfillmentPage,
  CompanyFranchiseInventoryPage,
  CompanyFranchisePage,
  CompanyFranchiseSalesPage,
  CompanyFranchiseShipFromStorePage,
  CompanyFranchiseStatsPage,
  CompanyFranchiseSupportRoutePage,
  CompanyFranchiseVariantDepositsPage,
  CompanyInventoryAnalyticsPage,
  CompanyMissingVariantsPage,
  CompanyPage,
  CompanyPickupRequestsPage,
  CompanyProductsPage,
  CompanyStatsPage,
  CompanyStockAlertsConfigPage,
  CompanyStockAlertsHistoryPage,
  CompanyStockAlertsNotificationsPage,
  CompanyStockAlertsPage,
  CompanyStockMovementsPage,
  CompanyStockReconciliationPage,
  CompanyWooLineItemsSummaryPage,
  CompanyWooRefundPage,
  CreateReviewPage,
  CustomerDetailPage,
  CustomersPage,
  DailyDeliveriesPage,
  DashboardPage,
  DeliveryDashboardPage,
  DeliveryEmployeeDashboardPage,
  DeliveryEmployeeProfilePage,
  DeliveryListPage,
  ExchangeRatesPage,
  ExpensesPage,
  ExpensesRecurringPage,
  ExpensesReportsPage,
  FranchiseBillsPage,
  FranchiseCustomersPage,
  FranchiseExpensesPage,
  FranchiseExpensesReportsPage,
  FranchiseInventoryPage,
  FranchiseMenuPage,
  FranchiseMissingVariantsPage,
  FranchisePickupRequestsPage,
  FranchiseProductsPage,
  FranchiseSalesPage,
  FranchiseShipFromStorePage,
  FranchiseStockAlertsConfigPage,
  FranchiseStockAlertsHistoryPage,
  FranchiseStockAlertsNotificationsPage,
  FranchiseStockAlertsPage,
  FranchiseStockReconciliationPage,
  FranchiseVariantDepositsPage,
  FranchiseWooRefundPage,
  MenuPage,
  ModeratorBrokenItemsDeclarationsPage,
  ModeratorBrokenItemsTransfersPage,
  ModeratorMobilePage,
  ModeratorStockAlertsHistoryPage,
  ModeratorStockAlertsNotificationsPage,
  ModeratorStockAlertsPage,
  PackingCheckPage,
  QuickActionsPage,
  RentUtilitiesPage,
  ReturnsPage,
  SalariesPage,
  SettingsPage,
  ShippingPage,
  UserAlgiersSalesPage,
  UserMenuPage,
  UserSalesPage,
  WarehousePage,
  WhatsAppSettingsPage,
  WooOrderPage,
} from "@/pages/page-ui-mode-switches";

export default function AppRouter() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/features" element={<FeaturesPage />} />
        // ANCHOR: AUTH PAGES
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        //! MY FRANCHISE ROUTES
        <Route path={"/myFranchise"}>
          <Route element={<FranchisePublicRoute />}>
            <Route path="login" element={<FranchiseLoginPage />} />
          </Route>
          //! FRANCHISE PRIVATE ROUTES
          <Route element={<FranchisePrivateRoute />}>
            <Route index element={<FranchiseMenuPage />} />
            <Route path="sales" element={<FranchiseSalesPage />} />
            <Route path="bills" element={<FranchiseBillsPage />} />
            <Route path="inventory" element={<FranchiseInventoryPage />} />
            <Route path="products" element={<FranchiseProductsPage />} />
            <Route path="missing-variants" element={<FranchiseMissingVariantsPage />} />
            <Route path="pickup-requests" element={<FranchisePickupRequestsPage />} />
            <Route path="stock-reconciliation" element={<FranchiseStockReconciliationPage />} />
            <Route path="variant-deposits" element={<FranchiseVariantDepositsPage />} />
            <Route path="ship-from-store" element={<FranchiseShipFromStorePage />} />
            <Route path="woo-refund" element={<FranchiseWooRefundPage />} />
            <Route
              path="ship-from-orders"
              element={<Navigate to="../ship-from-store?tab=orders" replace />}
            />
            <Route path="statistics" element={<CompanyFranchiseStatsPage />} />
            <Route path="crm">
              <Route path="customers" element={<FranchiseCustomersPage />} />
              <Route path="customers/:phone" element={<CustomerDetailPage />} />
            </Route>
            <Route path="expenses">
              <Route index element={<FranchiseExpensesPage />} />
              <Route path="reports" element={<FranchiseExpensesReportsPage />} />
            </Route>
            <Route path="stock-alerts">
              <Route index element={<FranchiseStockAlertsPage />} />
              <Route path="history" element={<FranchiseStockAlertsHistoryPage />} />
              <Route path="config" element={<FranchiseStockAlertsConfigPage />} />
              <Route path="notifications" element={<FranchiseStockAlertsNotificationsPage />} />
            </Route>
            <Route path="support" element={<Navigate to="/myFranchise" replace />} />
          </Route>
        </Route>
        //? USER ROUTES
        <Route path="moderator">
          <Route element={<UserPublicRoute />}>
            <Route path="login" element={<UserLoginPage />} />
          </Route>
          <Route element={<UserPrivateRoute />}>
            <Route index element={<UserMenuPage />} />
            <Route path="orders" element={<CompanyOrdersSwitchPage />} />
            <Route path="orders/:orderID" element={<WooOrderPage />} />
            <Route path="packing-check" element={<PackingCheckPage />} />
            <Route path="sales">
              <Route index element={<CompanySalesSwitchPage />} />
              <Route path="warehouse" element={<UserSalesPage />} />
              <Route path="algiers" element={<UserAlgiersSalesPage />} />
            </Route>
            <Route path="warehouse" element={<WarehousePage />} />
            <Route path="bills" element={<CompanyBillsSwitchPage />} />
            <Route path="suppliers">
              <Route index element={<CompanySuppliersSwitchPage />} />
              <Route path=":supplierID" element={<CompanySupplierSwitchPage />} />
            </Route>
            <Route
              path="unknown-returns"
              element={<CompanyUnknownReturnsSwitchPage />}
            />
            <Route path="advertising" element={<AdvertisingPage />} />
            <Route path="charges" element={<ChargesPage />} />
            <Route path="exchange-rates" element={<ExchangeRatesPage />} />
            <Route path="boxing" element={<BoxingPage />} />
            <Route path="rent-utilities" element={<RentUtilitiesPage />} />
            <Route path="returns" element={<ReturnsPage />} />
            <Route path="salaries" element={<SalariesPage />} />
            <Route path="shipping" element={<ShippingPage />} />
            <Route path="products" element={<CompanyProductsPage />} />
            <Route path="mobile" element={<ModeratorMobilePage />} />
            <Route path="franchises">
              <Route index element={<CompanyFranchisesSwitchPage />} />
              <Route path=":franchiseID" element={<ModFranchiseRoute />}>
                <Route index element={<CompanyFranchisePage />} />
                <Route path="sales" element={<CompanyFranchiseSalesPage />} />
                <Route path="bills" element={<CompanyFranchiseBillsPage />} />
                <Route
                  path="inventory"
                  element={<CompanyFranchiseInventoryPage />}
                />
                <Route path="ship-from-store" element={<CompanyFranchiseShipFromStorePage />} />
                <Route path="variant-deposits" element={<CompanyFranchiseVariantDepositsPage />} />
                <Route path="statistics" element={<CompanyFranchiseStatsPage />} />
                <Route path="support" element={<CompanyFranchiseSupportRoutePage />} />
              </Route>

            </Route>
            <Route path="order-tickets" element={<OrderTicketsSwitchPage />} />
            <Route path="missing-variants" element={<CompanyMissingVariantsPage />} />
            <Route path="pickup-requests" element={<CompanyPickupRequestsPage />} />
            <Route path="stock-reconciliation" element={<CompanyStockReconciliationPage />} />
            <Route path="delivery">
              <Route index element={<DeliveryListPage />} />
              <Route path=":id" element={<DeliveryDashboardPage />} />
              <Route path=":id/employees/:employeeId" element={<DeliveryEmployeeProfilePage />} />
            </Route>
            <Route path="stock-alerts">
              <Route index element={<ModeratorStockAlertsPage />} />
              <Route path="history" element={<ModeratorStockAlertsHistoryPage />} />
              <Route path="notifications" element={<ModeratorStockAlertsNotificationsPage />} />
            </Route>
            <Route path="broken-items-transfers" element={<ModeratorBrokenItemsTransfersPage />} />
            <Route path="stock-movements" element={<CompanyStockMovementsPage />} />
            <Route path="broken-items-declarations" element={<ModeratorBrokenItemsDeclarationsPage />} />
            <Route
              path="franchise-fulfillment"
              element={<CompanyFranchiseFulfillmentPage />}
            />
            <Route path="woo-refund" element={<CompanyWooRefundPage />} />
            <Route
              path="woo-line-items"
              element={<CompanyWooLineItemsSummaryPage />}
            />
            <Route
              path="ship-from-store"
              element={<Navigate to="franchise-fulfillment?tab=shipments" replace />}
            />
            <Route path="issues" element={<IssuesSwitchPage />} />
            <Route path="crm">
              <Route path="customers" element={<CustomersPage />} />
              <Route path="customers/:phone" element={<CustomerDetailPage />} />
              <Route path="deliveries" element={<DailyDeliveriesPage />} />
              <Route path="reviews/create" element={<CreateReviewPage />} />
            </Route>
          </Route>
        </Route>
        //! WARNING: PRIVATE ROUTES
        <Route element={<PrivateRoute />}>
          // ANCHOR: DASHBOARD PAGES
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/quick-actions" element={<QuickActionsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/company">
            <Route index element={<CompanyPage />} />
            <Route path=":companyID" element={<CompanyLayout />}>
              <Route index element={<CompanyControlPanelSwitchPage />} />
              <Route path="settings" element={<CompanySettingsSwitchPage />} />
              <Route path="franchises">
                <Route index element={<CompanyFranchisesSwitchPage />} />
                <Route path=":franchiseID" element={<SuperFranchiseRoute />}>
                  <Route index element={<CompanyFranchisePage />} />
                  <Route path="sales" element={<CompanyFranchiseSalesPage />} />
                  <Route path="bills" element={<CompanyFranchiseBillsPage />} />
                  <Route
                    path="inventory"
                    element={<CompanyFranchiseInventoryPage />}
                  />
                  <Route path="ship-from-store" element={<CompanyFranchiseShipFromStorePage />} />
                  <Route path="variant-deposits" element={<CompanyFranchiseVariantDepositsPage />} />
                  <Route
                    path="statistics"
                    element={<CompanyFranchiseStatsPage />}
                  />
                  <Route path="support" element={<CompanyFranchiseSupportRoutePage />} />
                </Route>
              </Route>
              <Route path="warehouse" element={<WarehousePage />} />
              <Route path="products" element={<CompanyProductsPage />} />
              <Route path="bills" element={<CompanyBillsSwitchPage />} />
              <Route path="suppliers">
                <Route index element={<CompanySuppliersSwitchPage />} />
                <Route path=":supplierID" element={<CompanySupplierSwitchPage />} />
              </Route>
              <Route path="orders" element={<CompanyOrdersSwitchPage />} />
              <Route path="orders/:orderID" element={<WooOrderPage />} />
              <Route path="packing-check" element={<PackingCheckPage />} />
              <Route path="sales">
                <Route index element={<CompanySalesSwitchPage />} />
                <Route path="warehouse" element={<CompanySalesWarehouseSwitchPage />} />
                <Route path="algiers" element={<CompanyAlgiersSalesSwitchPage />} />
              </Route>
              <Route
                path="unknown-returns"
                element={<CompanyUnknownReturnsSwitchPage />}
              />
              <Route path="charges" element={<ChargesPage />} />
              <Route path="exchange-rates" element={<ExchangeRatesPage />} />
              <Route path="advertising" element={<AdvertisingPage />} />
              <Route path="ads-intelligence" element={<AdsIntelligencePage />} />
              <Route path="boxing" element={<BoxingPage />} />
              <Route path="rent-utilities" element={<RentUtilitiesPage />} />
              <Route path="returns" element={<ReturnsPage />} />
              <Route path="salaries" element={<SalariesPage />} />
              <Route path="shipping" element={<ShippingPage />} />
              <Route path="expenses" element={<ExpensesPage />} />
              <Route path="expenses/recurring" element={<ExpensesRecurringPage />} />
              <Route path="expenses/reports" element={<ExpensesReportsPage />} />
              <Route path="statistics" element={<CompanyStatsPage />} />
              <Route path="iam" element={<IamSwitchPage />} />
              <Route path="whatsapp-settings" element={<WhatsAppSettingsPage />} />
              <Route
                path="inventory-analytics"
                element={<CompanyInventoryAnalyticsPage />}
              />
              <Route path="issues" element={<IssuesSwitchPage />} />
              <Route path="delivery">
                <Route index element={<DeliveryListPage />} />
                <Route path=":id" element={<DeliveryDashboardPage />} />
                <Route path=":id/employees/:employeeId" element={<DeliveryEmployeeProfilePage />} />
              </Route>
              <Route path="order-tickets" element={<OrderTicketsSwitchPage />} />
              <Route path="missing-variants" element={<CompanyMissingVariantsPage />} />
              <Route path="pickup-requests" element={<CompanyPickupRequestsPage />} />
              <Route path="stock-reconciliation" element={<CompanyStockReconciliationPage />} />
              <Route path="affiliates">
                <Route index element={<CompanyAffiliatesPage />} />
                <Route path=":affiliateID" element={<CompanyAffiliateDetailsPage />} />
              </Route>
              <Route path="affiliate-applications" element={<CompanyAffiliateApplicationsPage />} />
              <Route path="stock-alerts">
                <Route index element={<CompanyStockAlertsPage />} />
                <Route path="history" element={<CompanyStockAlertsHistoryPage />} />
                <Route path="config" element={<CompanyStockAlertsConfigPage />} />
                <Route path="notifications" element={<CompanyStockAlertsNotificationsPage />} />
              </Route>
              <Route path="broken-items-transfers" element={<CompanyBrokenItemsTransfersPage />} />
              <Route path="stock-movements" element={<CompanyStockMovementsPage />} />
              <Route path="broken-items-declarations" element={<CompanyBrokenItemsDeclarationsPage />} />
              <Route
                path="franchise-fulfillment"
                element={<CompanyFranchiseFulfillmentPage />}
              />
              <Route path="woo-refund" element={<CompanyWooRefundPage />} />
              <Route
                path="woo-line-items"
                element={<CompanyWooLineItemsSummaryPage />}
              />
              <Route
                path="ship-from-store"
                element={<Navigate to="franchise-fulfillment?tab=shipments" replace />}
              />
              <Route path="crm">
                <Route index element={<CustomersPage />} />
                <Route path="customers" element={<CustomersPage />} />
                <Route path="customers/:phone" element={<CustomerDetailPage />} />
                <Route path="deliveries" element={<DailyDeliveriesPage />} />
                <Route path="reviews/create" element={<CreateReviewPage />} />
              </Route>
            </Route>
          </Route>
          <Route path="/franchise" element={<MenuPage />} />
          <Route path="/inventory" element={<MenuPage />} />
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
        </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
        {/* Affiliate Routes */}
        <Route path="/affiliate">
          <Route element={<AffiliatePublicRoute />}>
            <Route path="login" element={<AffiliateLoginPage />} />
            <Route path="register" element={<AffiliateRegisterPage />} />
            <Route path="forgot-password" element={<AffiliateForgotPasswordPage />} />
          </Route>
          <Route element={<AffiliatePrivateRoute />}>
            <Route element={<AffiliateDashboardLayout />}>
              <Route index element={<AffiliateDashboardPage />} />
              <Route path="my-links" element={<AffiliateMyLinksPage />} />
              <Route 
                path="orders" 
                element={
                  <AffiliateProRoute>
                    <AffiliateOrdersPage />
                  </AffiliateProRoute>
                } 
              />
              <Route path="commissions" element={<AffiliateCommissionsPage />} />
              <Route path="payments" element={<AffiliatePaymentsPage />} />
              <Route path="settings" element={<AffiliateSettingsPage />} />
              {/* Add other affiliate dashboard pages here */}
            </Route>
          </Route>
        </Route>
        // ANCHOR: DELIVERY ROUTES
        <Route path="/delivery">
          // ! PRIVATE ROUTES
          <Route element={<DeliveryPrivateRoute />}>
            <Route index element={<DeliveryEmployeeDashboardPage />} />
          </Route>
          // ? PUBLIC ROUTES
          <Route element={<DeliveryPublicRoute />}>
            <Route path="login" element={<DeliveryLoginPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}

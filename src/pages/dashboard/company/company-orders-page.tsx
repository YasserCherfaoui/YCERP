import { RootState } from "@/app/store";
import AppBarBackButton from "@/components/common/app-bar-back-button";
import { ProductVariantCombobox } from "@/components/feature-specific/company-products/product-variant-combobox";
import BulkOperationsDialog from "@/components/feature-specific/orders/bulk-operations-dialog";
import { companyOrdersColumns } from "@/components/feature-specific/orders/company-orders-columns";
import CreateOrderFromScratchDialog from "@/components/feature-specific/orders/create-order-from-scratch-dialog.tsx";
import CreateRandomOrdersDevButton from "@/components/feature-specific/orders/create-random-orders-dev-dialog";
import ImportOrdersCSVDialog from "@/components/feature-specific/orders/import-orders-csv-dialog";
import OrderStatusCards from "@/components/feature-specific/orders/order-status-cards";
import ManagerStatusCards from "@/components/feature-specific/orders/manager-status-cards";
import YalidineReconciliationDialog from "@/components/feature-specific/orders/yalidine-reconciliation-dialog";
import YalidineDuplicateParcelsDialog from "@/components/feature-specific/orders/yalidine-duplicate-parcels-dialog";
import DeletedParcelReconciliationDialog from "@/components/feature-specific/orders/deleted-parcel-reconciliation-dialog";
import YalidineLabelsDrawer from "@/components/feature-specific/orders/yalidine-labels-drawer";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { DataTable } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useIsMobile } from "@/hooks/use-mobile";
import { useOrdersWithRealtime } from "@/hooks/use-orders-with-realtime";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { User } from "@/models/data/user.model";
import { YALIDINE_STATUSES } from "@/models/data/woo-order.model";
import { getCompanyInventory } from "@/services/inventory-service";
import { getMyCompanyFranchises } from "@/services/franchise-service";
import { assignOrders, shuffleOrders } from "@/services/order-service";
import { getUsersByCompany } from "@/services/user-service";
import {
    dispatchWooCommerceOrders,
    exportWooCommerceOrders,
    getNoestStatuses,
    refreshNoestStatuses,
    refreshWooCommerceStatus,
    syncDispatchingOrders,
} from "@/services/woocommerce-service";
import { cities } from "@/utils/algeria-cities";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
    Calendar as CalendarIcon, CheckCircleIcon,
    Loader2,
    LoaderIcon,
    PackageIcon,
    RefreshCcwIcon,
    Rocket,
    RotateCcwIcon,
    SendIcon,
    ShuffleIcon,
    TruckIcon,
    Undo2Icon,
    Upload,
    UserIcon,
    XCircleIcon,
    AlertTriangleIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { DateRange } from "react-day-picker";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import AssignOrdersDialog from "./AssignOrdersDialog";
import ShuffleOrdersDialog from "./ShuffleOrdersDialog";

export default function CompanyOrdersPage({
  onSwitchView,
}: {
  onSwitchView?: () => void;
}) {
  const isMobile = useIsMobile();
  const companyFromStore = useSelector((state: RootState) => state.company.company);
  const userCompany = useSelector((state: RootState) => state.user.company);
  const { pathname } = useLocation();
  const isModerator = pathname.includes("moderator");
  const isAdministrator = useSelector((state: RootState) => state.auth.isAuthenticated);
  const company = isModerator ? userCompany : companyFromStore;
  // Mock data for demonstration

  if (!company) {
    return <div>No company selected</div>;
  }

  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [selectedStatus, setSelectedStatus] = useState("unconfirmed");
  const [selectedUser, setSelectedUser] = useState<number | undefined>(
    undefined
  );
  const [selectedWilaya, setSelectedWilaya] = useState<string | undefined>(
    undefined
  );
  const [phoneNumber, setPhoneNumber] = useState<string>("");
  const [debouncedPhoneNumber, setDebouncedPhoneNumber] = useState<string>("");
  const [selectedYalidineStatus, setSelectedYalidineStatus] = useState<
    string | undefined
  >(undefined);
  const [selectedConfirmedVariant, setSelectedConfirmedVariant] = useState<
    number | undefined
  >(undefined);
  const [selectedFranchise, setSelectedFranchise] = useState<number | undefined>(
    undefined
  );
  const [selectedShippingProvider, setSelectedShippingProvider] = useState<
    string | undefined
  >(undefined);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(
    undefined
  );

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedPhoneNumber(phoneNumber);
    }, 1000);
    return () => {
      clearTimeout(handler);
    };
  }, [phoneNumber]);

  const { orders, meta } = useOrdersWithRealtime(
    currentPage,
    pageSize,
    selectedStatus,
    selectedUser,
    selectedWilaya,
    debouncedPhoneNumber,
    selectedYalidineStatus,
    undefined,
    undefined,
    selectedConfirmedVariant,
    company.ID,
    selectedFranchise,
    selectedShippingProvider
  );

  useEffect(() => {
    setCurrentPage(0);
  }, [selectedStatus, selectedUser, selectedWilaya, selectedShippingProvider]);

  useEffect(() => {
    setCurrentPage(0);
  }, [pageSize]);

  useQuery({
    queryKey: ["inventory", company.ID],
    queryFn: () => getCompanyInventory(company!.ID),
    enabled: Boolean(company && company.ID),
  }); // --- Shuffle Dialog State ---
  const [shuffleOpen, setShuffleOpen] = useState(false);
  const { data: usersData } = useQuery({
    queryKey: ["users", company.ID],
    queryFn: () => getUsersByCompany(company!.ID),
  });
  const users = usersData?.data || [];

  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { mutate: shuffleOrdersMutation } = useMutation({
    mutationFn: shuffleOrders,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast({
        title: "Orders shuffled successfully",
        description: "Orders have been shuffled successfully",
      });
      setShuffleOpen(false);
    },
    onError: () => {
      toast({
        title: "Failed to shuffle orders",
        description: "Failed to shuffle orders",
        variant: "destructive",
      });
    },
  });
  const handleShuffleSubmit = (data: { selected_users: number[] }) => {
    // TODO: Send shuffle request to backend
    console.log("Shuffle request:", data);
    shuffleOrdersMutation(data);
  };
  const [selectedRows, setSelectedRows] = useState<string[]>([]);

  // --- Assign Dialog State ---
  const [assignOpen, setAssignOpen] = useState(false);
  // Placeholder mutation for assigning orders (implement in order-service.ts)
  const { mutate: assignOrdersMutation } = useMutation({
    mutationFn: assignOrders,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast({
        title: "Orders assigned successfully",
        description: "Orders have been assigned successfully",
      });
      setAssignOpen(false);
      setSelectedRows([]);
    },
    onError: () => {
      toast({
        title: "Failed to assign orders",
        description: "Failed to assign orders",
        variant: "destructive",
      });
    },
  });
  const handleAssignSubmit = (data: {
    orders_ids: number[];
    user_id: number;
  }) => {
    assignOrdersMutation(data);
  };

  // --- Bulk Operations Dialog State ---
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);

  const {
    mutate: dispatchWooCommerceOrdersMutation,
    isPending: dispatchWooCommerceOrdersLoading,
  } = useMutation({
    mutationFn: dispatchWooCommerceOrders,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast({
        title: "Orders dispatched successfully",
        description: "Orders have been dispatched successfully",
      });
      setBulkDialogOpen(false);
    },
    onError: () => {
      toast({
        title: "Failed to dispatch orders",
        description: "Failed to dispatch orders",
        variant: "destructive",
      });
    },
  });
  const {
    mutate: exportWooCommerceOrdersMutation,
    isPending: exportWooCommerceOrdersLoading,
  } = useMutation({
    mutationFn: exportWooCommerceOrders,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({
        queryKey: ["yalidine-parcel-labels-pending"],
      });
      queryClient.invalidateQueries({
        queryKey: ["yalidine-parcel-labels-downloaded"],
      });
      toast({
        title: "Orders exported successfully",
        description: "Orders have been exported successfully",
      });
      setBulkDialogOpen(false);
    },
    onError: () => {
      toast({
        title: "Failed to export orders",
        description: "Failed to export orders",
        variant: "destructive",
      });
    },
  });

  const {
    mutate: refreshWooCommerceStatusMutation,
    isPending: refreshWooCommerceStatusLoading,
  } = useMutation({
    mutationFn: refreshWooCommerceStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast({
        title: "WooCommerce status refreshed successfully",
        description: "WooCommerce status has been refreshed successfully",
      });
    },
    onError: () => {
      toast({
        title: "Failed to refresh WooCommerce status",
        description: "Failed to refresh WooCommerce status",
        variant: "destructive",
      });
    },
  });

  const {
    mutate: refreshNoestStatusesMutation,
    isPending: refreshNoestStatusesLoading,
  } = useMutation({
    mutationFn: () => refreshNoestStatuses(company.ID),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["noest-statuses"] });
      toast({
        title: "NOEST statuses refreshed",
        description: `Checked ${data.data?.checked || 0} orders, ${data.data?.with_activity || 0} with activity, updated ${data.data?.updated || 0}`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to refresh NOEST statuses",
        description: error.message || "Failed to refresh NOEST statuses",
        variant: "destructive",
      });
    },
  });

  const {
    mutate: syncDispatchingOrdersMutation,
    isPending: syncDispatchingOrdersLoading,
  } = useMutation({
    mutationFn: syncDispatchingOrders,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast({
        title: "Dispatching orders synced successfully",
        description: `Updated ${data.data?.updated_to_deliviring || 0} orders to deliviring, ${data.data?.updated_orders || 0} status updates`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to sync dispatching orders",
        description: error.message || "Failed to sync dispatching orders",
        variant: "destructive",
      });
    },
  });

  const handleExportSubmit = (orderIDs: number[]) => {
    exportWooCommerceOrdersMutation(orderIDs);
    setSelectedRows([]);
  };
  const handleDispatchSubmit = (orderIDs: number[]) => {
    dispatchWooCommerceOrdersMutation(orderIDs);
    setSelectedRows([]);
  };

  // --- Import Orders CSV Dialog State ---
  const [importCSVOpen, setImportCSVOpen] = useState(false);
  // Add state for create order dialog
  const [createOrderOpen, setCreateOrderOpen] = useState(false);
  const [yalidineReconciliationOpen, setYalidineReconciliationOpen] = useState(false);
  const [duplicateParcelsOpen, setDuplicateParcelsOpen] = useState(false);
  const [deletedParcelReconciliationOpen, setDeletedParcelReconciliationOpen] = useState(false);

  // Statuses and icons
  const statusTabs = [
    {
      value: "unconfirmed",
      label: "Unconfirmed",
      icon: <PackageIcon className="w-4 h-4 mr-1" />,
    },
    {
      value: "packing",
      label: "Packing",
      icon: <LoaderIcon className="w-4 h-4 mr-1" />,
    },
    {
      value: "dispaching",
      label: "Dispaching",
      icon: <TruckIcon className="w-4 h-4 mr-1" />,
    },
    {
      value: "deliviring",
      label: "Deliviring",
      icon: <SendIcon className="w-4 h-4 mr-1" />,
    },
    {
      value: "orphaned",
      label: "Orphaned",
      icon: <AlertTriangleIcon className="w-4 h-4 mr-1" />
    },
    {
      value: "delivered",
      label: "Delivered",
      icon: <CheckCircleIcon className="w-4 h-4 mr-1" />,
    },
    {
      value: "returning",
      label: "Returning",
      icon: <RotateCcwIcon className="w-4 h-4 mr-1" />,
    },
    {
      value: "returned",
      label: "Returned",
      icon: <Undo2Icon className="w-4 h-4 mr-1" />,
    },
    {
      value: "cancelled",
      label: "Cancelled",
      icon: <XCircleIcon className="w-4 h-4 mr-1" />,
    },
    {
      value: "relaunched",
      label: "Relaunched",
      icon: <Rocket className="w-4 h-4 mr-1" />,
    },
  ];

  const { data: franchisesData } = useQuery({
    queryKey: ["company-franchises", company.ID],
    queryFn: () => getMyCompanyFranchises(company.ID),
    enabled: Boolean(company?.ID),
  });
  const franchises = franchisesData?.data ?? [];

  const { data: noestStatusesData } = useQuery({
    queryKey: ["noest-statuses", company.ID],
    queryFn: () => getNoestStatuses(company.ID),
    enabled: Boolean(company?.ID) && selectedShippingProvider === "noest",
  });
  const noestStatuses = noestStatusesData?.data ?? [];

  const { data: inventoryData } = useQuery({
    queryKey: ["inventory", company.ID],
    queryFn: () => getCompanyInventory(company!.ID),
    enabled: Boolean(company && company.ID),
  });
  const allVariants =
    inventoryData?.data?.items
      .map((item) => item.product_variant)
      .filter((v): v is NonNullable<typeof v> => Boolean(v)) || [];

  const yalidineReconciliationFilters = useMemo(
    () => ({
      status: selectedStatus,
      company_id: String(company.ID),
      taken_by_id: selectedUser !== undefined ? String(selectedUser) : "",
      wilaya: selectedWilaya ?? "",
      phone_number: debouncedPhoneNumber,
      shipping_provider:
        selectedShippingProvider === "my_companies" || selectedShippingProvider === "noest"
          ? selectedShippingProvider
          : "",
      yalidine_status: selectedYalidineStatus ?? "",
      product_variant_id:
        selectedConfirmedVariant !== undefined
          ? String(selectedConfirmedVariant)
          : "",
    }),
    [
      selectedStatus,
      company.ID,
      selectedUser,
      selectedWilaya,
      debouncedPhoneNumber,
      selectedShippingProvider,
      selectedYalidineStatus,
      selectedConfirmedVariant,
    ]
  );

  return (
    <div className="p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <AppBarBackButton destination="Menu" />
          {onSwitchView && (
            <Button type="button" variant="outline" onClick={onSwitchView}>
              Modern view
            </Button>
          )}
          <h1 className="truncate text-lg font-bold sm:text-2xl">WooCommerce Orders</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {!isModerator && (
            <Button onClick={() => setShuffleOpen(true)}>
              <ShuffleIcon className="h-4 w-4" />
              <span className="sm:hidden">Shuffle</span>
              <span className="hidden sm:inline">Shuffle Orders</span>
            </Button>
          )}
          <Button
            onClick={() => refreshWooCommerceStatusMutation()}
            disabled={refreshWooCommerceStatusLoading}
          >
            <RefreshCcwIcon className="h-4 w-4" />
            <span className="sm:hidden">Refresh</span>
            <span className="hidden sm:inline">Refresh Status</span>
            {refreshWooCommerceStatusLoading && (
              <Loader2 className="ml-2 h-4 w-4 animate-spin" />
            )}
          </Button>
          {(selectedShippingProvider === "noest" || selectedShippingProvider === undefined) && (
            <Button
              variant="outline"
              onClick={() => refreshNoestStatusesMutation()}
              disabled={refreshNoestStatusesLoading}
            >
              <RefreshCcwIcon className="h-4 w-4" />
              <span className="sm:hidden">NOEST</span>
              <span className="hidden sm:inline">Refresh NOEST</span>
              {refreshNoestStatusesLoading && (
                <Loader2 className="ml-2 h-4 w-4 animate-spin" />
              )}
            </Button>
          )}
          {selectedStatus === "dispaching" && selectedShippingProvider !== "noest" && (
            <Button
              onClick={() => syncDispatchingOrdersMutation()}
              disabled={syncDispatchingOrdersLoading}
              variant="outline"
            >
              <RefreshCcwIcon className="h-4 w-4" />
              <span className="sm:hidden">Sync</span>
              <span className="hidden sm:inline">Sync with Yalidine</span>
              {syncDispatchingOrdersLoading && (
                <Loader2 className="ml-2 h-4 w-4 animate-spin" />
              )}
            </Button>
          )}
          {selectedShippingProvider !== "noest" && (
            <Button
              variant="outline"
              onClick={() => setYalidineReconciliationOpen(true)}
            >
              <span className="sm:hidden">Reconcile</span>
              <span className="hidden sm:inline">Reconcile Yalidine</span>
            </Button>
          )}
          {selectedShippingProvider !== "noest" && (
            <Button
              variant="outline"
              disabled={selectedRows.length === 0}
              onClick={() => setDuplicateParcelsOpen(true)}
            >
              <span className="sm:hidden">Duplicates</span>
              <span className="hidden sm:inline">Duplicate parcels</span>
            </Button>
          )}
          <YalidineLabelsDrawer companyId={company.ID} />
          {selectedShippingProvider !== "noest" && (
            <Button
              variant="outline"
              onClick={() => setDeletedParcelReconciliationOpen(true)}
            >
              <span className="sm:hidden">Deleted parcel</span>
              <span className="hidden sm:inline">Deleted Yalidine Parcel</span>
            </Button>
          )}
          {!isModerator && (
            <Button
              onClick={() => setAssignOpen(true)}
              disabled={selectedRows.length === 0}
            >
              <UserIcon className="h-4 w-4" />
              <span className="sm:hidden">Assign</span>
              <span className="hidden sm:inline">Assign Orders</span>
            </Button>
          )}
          <Button
            onClick={() => setBulkDialogOpen(true)}
            disabled={selectedRows.length === 0}
          >
            Bulk
          </Button>
          <Button variant="default" onClick={() => setCreateOrderOpen(true)}>
            + Create Order
          </Button>
          {!isModerator && <CreateRandomOrdersDevButton companyId={company.ID} />}
          {!isModerator && (
            <Button
              variant="secondary"
              onClick={() => setImportCSVOpen(true)}
            >
              <Upload className="mr-1 h-4 w-4" />
              Import CSV
            </Button>
          )}
        </div>
      </div>
      <div className="pt-6">
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm">
            <span>Filter by User</span>
            <Select
              value={selectedUser !== undefined ? String(selectedUser) : "all"}
              onValueChange={(e) =>
                setSelectedUser(e === "all" ? undefined : Number(e))
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All Users" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                {users.map((user: User) => (
                  <SelectItem key={user.ID} value={String(user.ID)}>
                    {user.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span>Filter by Wilaya</span>
            <Select
              value={selectedWilaya || "all"}
              onValueChange={(e) =>
                setSelectedWilaya(e === "all" ? undefined : e)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All Wilayas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Wilayas</SelectItem>
                {cities
                  .sort((a, b) => a.label.localeCompare(b.label))
                  .map((city) => (
                    <SelectItem key={city.key} value={city.key}>
                      {city.label}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </label>
          {selectedShippingProvider !== "my_companies" && (
            <label className="flex flex-col gap-1 text-sm">
              <span>
                {selectedShippingProvider === "noest"
                  ? "Filter by NOEST Status"
                  : "Filter by Yalidine Status"}
              </span>
              <Select
                value={selectedYalidineStatus || "all"}
                onValueChange={(e) =>
                  setSelectedYalidineStatus(e === "all" ? undefined : e)
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={
                      selectedShippingProvider === "noest"
                        ? "All NOEST Statuses"
                        : "All Yalidine Statuses"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {selectedShippingProvider === "noest"
                      ? "All NOEST Statuses"
                      : "All Yalidine Statuses"}
                  </SelectItem>
                  {selectedShippingProvider === "noest"
                    ? noestStatuses.map((option) => (
                        <SelectItem key={option.status} value={option.status}>
                          {option.status} ({option.count})
                        </SelectItem>
                      ))
                    : Object.values(YALIDINE_STATUSES).map((status) => (
                        <SelectItem key={status} value={status}>
                          {status}
                        </SelectItem>
                      ))}
                </SelectContent>
              </Select>
            </label>
          )}
          <label className="flex flex-col gap-1 text-sm">
            <span>Confirmed Order Item</span>
            <ProductVariantCombobox
              variants={allVariants}
              value={selectedConfirmedVariant}
              onChange={setSelectedConfirmedVariant}
              placeholder="Select confirmed item..."
              extraText={inventoryData?.data?.items
                .find((i) => i.product_variant_id === selectedConfirmedVariant)
                ?.quantity.toString()}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span>Ship-from franchise</span>
            <Select
              value={selectedFranchise ? String(selectedFranchise) : "all"}
              onValueChange={(value) =>
                setSelectedFranchise(value === "all" ? undefined : Number(value))
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All franchises" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All franchises</SelectItem>
                {franchises.map((franchise) => (
                  <SelectItem key={franchise.ID} value={String(franchise.ID)}>
                    {franchise.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span>Filter by Phone Number</span>
            <Input
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              className="w-full"
              placeholder="Enter phone number"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span>Filter by Shipping Provider</span>
            <Select
              value={selectedShippingProvider || "all"}
              onValueChange={(e) => {
                setSelectedShippingProvider(e === "all" ? undefined : e);
                setSelectedYalidineStatus(undefined);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All Providers" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Providers</SelectItem>
                <SelectItem value="my_companies">My Companies</SelectItem>
                <SelectItem value="yalidine">Yalidine</SelectItem>
                <SelectItem value="noest">NOEST</SelectItem>
              </SelectContent>
            </Select>
          </label>
        </div>
      </div>

      {/* Order Status Cards - For Administrators and Moderators */}
      {(isAdministrator || isModerator) && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <h2 className="text-lg font-semibold">Order Status Overview</h2>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal sm:w-auto",
                    !dateRange && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateRange?.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, "LLL dd, y")} -{" "}
                        {format(dateRange.to, "LLL dd, y")}
                      </>
                    ) : (
                      format(dateRange.from, "LLL dd, y")
                    )
                  ) : (
                    <span>Pick a date range (defaults to last 30 days)</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange?.from}
                  selected={dateRange}
                  onSelect={setDateRange}
                  numberOfMonths={isMobile ? 1 : 2}
                />
                <div className="flex justify-end p-2 border-t">
                  <Button size="sm" variant="ghost" onClick={() => setDateRange(undefined)}>
                    Reset
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
          <OrderStatusCards 
            wilaya={selectedWilaya}
            shippingProvider={selectedShippingProvider}
            companyId={company.ID}
            dateFrom={dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : undefined}
            dateTo={dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : undefined}
          />
          <Accordion type="single" collapsible className="mt-6">
            <AccordionItem value="manager-statistics">
              <AccordionTrigger>
                <h2 className="text-xl font-semibold">Manager Statistics</h2>
              </AccordionTrigger>
              <AccordionContent>
                <ManagerStatusCards 
                  wilaya={selectedWilaya}
                  shippingProvider={selectedShippingProvider}
                  companyId={company.ID}
                  dateFrom={dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : undefined}
                  dateTo={dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : undefined}
                />
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="taken-by-statistics">
              <AccordionTrigger>
                <h2 className="text-xl font-semibold">Taken-by Statistics</h2>
              </AccordionTrigger>
              <AccordionContent>
                <ManagerStatusCards 
                  groupBy="taken_by"
                  wilaya={selectedWilaya}
                  shippingProvider={selectedShippingProvider}
                  companyId={company.ID}
                  dateFrom={dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : undefined}
                  dateTo={dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : undefined}
                />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      )}

      {/* Tabs for order statuses */}
      <Tabs
        value={selectedStatus}
        onValueChange={setSelectedStatus}
        className="w-full mt-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <span>Page size:</span>
          <Select
            value={String(pageSize)}
            onValueChange={(value) => setPageSize(Number(value))}
          >
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Page size" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="25">25</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="100">100</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <TabsList className="mb-4 flex flex-wrap gap-2">
          {statusTabs.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="flex items-center gap-1"
            >
              {tab.icon}
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {statusTabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value}>
            <DataTable
              columns={companyOrdersColumns}
              data={orders}
              searchColumn="phone"
              getRowId={(row) => String(row.id)}
              selectedRows={selectedRows}
              setSelectedRows={setSelectedRows}
              paginationMeta={meta}
              onPageChange={setCurrentPage}
              currentPage={currentPage}
              searchBar={false}
            />
          </TabsContent>
        ))}
      </Tabs>
      {/* Shuffle and Assign dialogs */}
      {!isModerator && (
        <>
          <ShuffleOrdersDialog
            open={shuffleOpen}
            onClose={() => setShuffleOpen(false)}
            users={users}
            orders={orders || []}
            onSubmit={handleShuffleSubmit}
          />
          <AssignOrdersDialog
            open={assignOpen}
            onClose={() => setAssignOpen(false)}
            users={users}
            orderIds={selectedRows.map(Number)}
            onSubmit={handleAssignSubmit}
          />
        </>
      )}
      <BulkOperationsDialog
        open={bulkDialogOpen}
        setOpen={setBulkDialogOpen}
        selectedCount={selectedRows.length}
        onDispatch={() => handleDispatchSubmit(selectedRows.map(Number))}
        onExport={() => handleExportSubmit(selectedRows.map(Number))}
        dispatchLoading={dispatchWooCommerceOrdersLoading}
        exportLoading={exportWooCommerceOrdersLoading}
      />
      {!isModerator && (
        <ImportOrdersCSVDialog
          open={importCSVOpen}
          setOpen={setImportCSVOpen}
        />
      )}
      <CreateOrderFromScratchDialog
        open={createOrderOpen}
        setOpen={setCreateOrderOpen}
      />
      <YalidineReconciliationDialog
        open={yalidineReconciliationOpen}
        setOpen={setYalidineReconciliationOpen}
        filters={yalidineReconciliationFilters}
      />
      <YalidineDuplicateParcelsDialog
        open={duplicateParcelsOpen}
        setOpen={setDuplicateParcelsOpen}
        orderIds={selectedRows.map(Number)}
      />
      <DeletedParcelReconciliationDialog
        open={deletedParcelReconciliationOpen}
        setOpen={setDeletedParcelReconciliationOpen}
        filters={yalidineReconciliationFilters}
      />
    </div>
  );
}

import { RootState } from "@/app/store";
import { ProductVariantCombobox } from "@/components/feature-specific/company-products/product-variant-combobox";
import { DjezzyStudentDiscountControl } from "@/components/feature-specific/djezzy/djezzy-student-discount-control";
import { FidelityCouponControl } from "@/components/feature-specific/fidelity/fidelity-coupon-control";
import { FidelityDiscountRow } from "@/components/feature-specific/fidelity/fidelity-discount-row";
import { useFidelityCouponAmount } from "@/hooks/use-fidelity";
import {
  computeDjezzyDiscount,
  computeOrderNonPromoSubtotal,
} from "@/utils/djezzy-pricing";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox-standalone";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { createOrderSchema, CreateOrderSchema } from "@/schemas/order";
import { getDeliveryCompanies } from "@/services/delivery-service";
import { getCompanyInventory } from "@/services/inventory-service";
import {
  getNoestCommunes,
  getNoestDesks,
  getNoestFees,
  getNoestWilayas,
  getYalidineCenters,
  getYalidineCommunes,
  getYalidinePricing,
} from "@/services/order-service";
import { confirmWooCommerceOrderFromScratch } from "@/services/woocommerce-service";
import { CarrierRadioGroup } from "@/components/feature-specific/orders/carrier-radio-group";
import { FranchiseOrderFulfillmentSection } from "./franchise-order-fulfillment-section";
import { getMyCompanyFranchises } from "@/services/franchise-service";
import { algerCities, cities } from "@/utils/algeria-cities";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Dices } from "lucide-react";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";

const DEV_PREFILL_NAMES = [
  "Ahmed Benali",
  "Sara Meziane",
  "Karim Bouzid",
  "Nadia Cherif",
  "Yacine Hamidi",
];

const DEV_PREFILL_PHONES = [
  "0550123456",
  "0661234567",
  "0770084275",
  "0541987654",
  "0790123789",
];

const DEV_PREFILL_STREETS = [
  "Rue Didouche Mourad",
  "Cité 1000 Logements",
  "Hai El Badr",
  "Boulevard Mohamed V",
  "Rue Larbi Ben M'hidi",
];

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function CreateOrderFromScratchDialog({
  open,
  setOpen,
  ordersQueryKey,
  initialCustomerName,
  initialCustomerPhone,
  orderTicketId,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  ordersQueryKey?: any[];
  initialCustomerName?: string;
  initialCustomerPhone?: string;
  orderTicketId?: number;
}) {
  let company = useSelector((state: RootState) => state.company.company);
  const { pathname } = useLocation();
  const isModerator = pathname.includes("moderator");
  if (isModerator) {
    company = useSelector((state: RootState) => state.user.company);
  }
  if (!company) {
    return null;
  }

  const { data: inventoryData } = useQuery({
    queryKey: ["inventory", company.ID],
    queryFn: () => getCompanyInventory(company.ID),
    enabled: Boolean(company && company.ID),
  });
  const allVariants =
    inventoryData?.data?.items
      .map((item) => item.product_variant)
      .filter((v): v is NonNullable<typeof v> => Boolean(v)) || [];

  // Build a map from qr_code to ProductVariant
  const qrCodeToVariant: Record<string, (typeof allVariants)[number]> = {};
  for (const variant of allVariants) {
    if (variant.qr_code) {
      qrCodeToVariant[variant.qr_code] = variant;
    }
  }

  const form = useForm<CreateOrderSchema>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: {
      company_id: company.ID,
      woo_order_id: undefined,
      shipping: {
        full_name: initialCustomerName || "",
        phone_number: initialCustomerPhone || "",
        address: "",
        city: "",
        state: "",
        delivery_id: undefined,
        comments: "",
        commune: "",
        wilaya: "",
        from_wilaya_id: undefined,
        from_wilaya_name: "",
      },
      order_items: [],
      total: 0,
      status: "unconfirmed",
      discount: 0,
      taken_by_id: undefined,
      shipping_provider: "yalidine",
      delivery_type: "home",
      selected_commune: "",
      selected_center: "",
      first_delivery_cost: 0,
      second_delivery_cost: 0,
      order_ticket_id: orderTicketId,
      ship_from_franchise: false,
      franchise_id: undefined,
    },
    // mode: "onChange",
  });

  const {
    setValue,
    watch,
    handleSubmit,
    formState: { errors },
  } = form;

  const shipping = watch("shipping");
  const discount = watch("discount");
  const couponCode = watch("fidelity_coupon_code");
  const couponDiscountOn = useFidelityCouponAmount(company.ID, couponCode);
  const orderItems = watch("order_items");
  const fromWilayaId = watch("shipping.from_wilaya_id");
  const { data: franchisesData } = useQuery({
    queryKey: ["company-franchises", company.ID],
    queryFn: () => getMyCompanyFranchises(company.ID),
    enabled: Boolean(company?.ID && open),
  });
  const franchises = franchisesData?.data ?? [];
  const originWilayaId =
    watch("ship_from_franchise") && fromWilayaId ? Number(fromWilayaId) : 16;

  // Fetch yalidine Pricing with react-query
  const { data: yalidinePricing } = useQuery({
    queryKey: [
      "yalidine-pricing",
      originWilayaId,
      shipping.state,
      watch("delivery_type") === "home"
        ? watch("selected_commune")
        : watch("selected_center"),
      watch("delivery_type"),
    ],
    queryFn: () => getYalidinePricing(originWilayaId, Number(shipping.state) ?? 16),
    select: (res) => res.data,
    enabled:
      watch("shipping_provider") === "yalidine" &&
      Boolean(shipping.state) &&
      ((watch("delivery_type") === "home" &&
        Boolean(watch("selected_commune"))) ||
        (watch("delivery_type") === "stopdesk" &&
          Boolean(watch("selected_center")))) &&
      open,
  });

  // Fetch yalidine Centers with react-query (for centers only)
  const { data: yalidineCenters } = useQuery({
    queryKey: ["yalidine-centers", shipping.state],
    queryFn: () => getYalidineCenters(Number(shipping.state)),
    select: (res) => res.data,
    enabled:
      watch("shipping_provider") === "yalidine" &&
      watch("delivery_type") === "stopdesk" &&
      Boolean(shipping.state) &&
      open,
  });

  // Fetch communes for selected state using getYalidineCommunes
  const {
    data: yalidineCommunes,
    isLoading: communesLoading,
    isError: communesError,
  } = useQuery({
    queryKey: ["yalidine-communes", shipping.state],
    queryFn: () => getYalidineCommunes(Number(shipping.state)),
    select: (res) => res.data?.data ?? [],
    enabled:
      watch("shipping_provider") === "yalidine" &&
      watch("delivery_type") === "home" &&
      Boolean(shipping.state) &&
      open,
  });

  const { data: noestWilayas } = useQuery({
    queryKey: ["noest-wilayas"],
    queryFn: getNoestWilayas,
    select: (res) => (res.data ?? []).filter((wilaya) => wilaya.is_active !== 0),
    enabled: watch("shipping_provider") === "noest" && open,
  });
  const { data: noestFees } = useQuery({
    queryKey: ["noest-fees", shipping.state],
    queryFn: () => getNoestFees(Number(shipping.state)),
    select: (res) => res.data,
    enabled:
      watch("shipping_provider") === "noest" && Boolean(shipping.state) && open,
  });
  const {
    data: noestCommunes,
    isLoading: noestCommunesLoading,
    isError: noestCommunesError,
  } = useQuery({
    queryKey: ["noest-communes", shipping.state],
    queryFn: () => getNoestCommunes(Number(shipping.state)),
    select: (res) => res.data ?? [],
    enabled:
      watch("shipping_provider") === "noest" &&
      watch("delivery_type") === "home" &&
      Boolean(shipping.state) &&
      open,
  });
  const { data: noestDesks } = useQuery({
    queryKey: ["noest-desks", shipping.state],
    queryFn: () => getNoestDesks(Number(shipping.state)),
    select: (res) => res.data ?? [],
    enabled:
      watch("shipping_provider") === "noest" &&
      watch("delivery_type") === "stopdesk" &&
      Boolean(shipping.state) &&
      open,
  });

  // Fetch delivery companies for 'My Delivery Companies' option
  const {
    data: deliveryCompaniesData,
    isLoading: deliveryCompaniesLoading,
    isError: deliveryCompaniesError,
  } = useQuery({
    queryKey: ["delivery-companies"],
    queryFn: getDeliveryCompanies,
    enabled: watch("shipping_provider") === "my_companies" && open,
    select: (res) => res.data,
  });

  // Reset commune/center when state or delivery type changes
  useEffect(() => {
    setValue("selected_commune", "");
    setValue("selected_center", "");
  }, [shipping.state, watch("delivery_type")]);

  // Set commune when center changes
  const yalidineCenter = watch("selected_center");
  useEffect(() => {
    if (watch("shipping_provider") !== "yalidine" || !yalidineCenter) return;
    const center = (yalidineCenters?.data || []).find(
      (c) => String(c.center_id) === yalidineCenter
    );
    if (center) {
      setValue("selected_commune", String(center.commune_id));
      setValue("shipping.commune", String(center.commune_name));
    }
  }, [yalidineCenter, watch("shipping_provider")]);

  // Map product_variant_id to cost for quick lookup
  const variantCostMap: Record<number, number> = {};
  if (inventoryData?.data?.items) {
    for (const item of inventoryData.data.items) {
      if (item.product_variant_id && typeof item.product?.price === "number") {
        variantCostMap[item.product_variant_id] = item.product.price;
      }
    }
  }

  // Helper to find variant by SKU
  const getVariantCost = (variantId: number) => variantCostMap[variantId] || 0;

  // Compute the delivery fee
  const computeDeliveryFee = () => {
    let deliveryFee = 0;
    if (watch("shipping_provider") === "yalidine" && yalidinePricing) {
      let communePricing = null;
      if (watch("delivery_type") === "home") {
        communePricing =
          watch("selected_commune") && yalidinePricing.per_commune
            ? yalidinePricing.per_commune[String(watch("selected_commune"))]
            : undefined;
        deliveryFee = communePricing?.express_home ?? 0;
      } else if (
        watch("delivery_type") === "stopdesk" &&
        yalidineCenters &&
        watch("selected_center")
      ) {
        const center = (yalidineCenters.data || []).find(
          (c) => String(c.center_id) === watch("selected_center")
        );
        if (center && center.commune_id && yalidinePricing.per_commune) {
          communePricing =
            yalidinePricing.per_commune[String(center.commune_id)];
          deliveryFee = communePricing?.express_desk ?? 0;
        }
      }
    }
    if (watch("shipping_provider") === "noest" && noestFees) {
      if (watch("delivery_type") === "stopdesk" && watch("selected_center")) {
        deliveryFee = noestFees.stopdesk;
      } else if (watch("delivery_type") === "home" && watch("selected_commune")) {
        deliveryFee = noestFees.home;
      }
    }
    return deliveryFee;
  };

  const deliveryFee = computeDeliveryFee();

  // Add a ref to track if the user has edited second_delivery_cost
  const userEditedSecondDelivery = useRef(false);
  const pendingDevPrefillCommune = useRef(false);
  const noestQuoteSelection = [
    watch("shipping_provider"),
    shipping.state,
    watch("delivery_type"),
    watch("selected_commune"),
    watch("selected_center"),
  ].join("|");

  useEffect(() => {
    if (!noestQuoteSelection.startsWith("noest|")) return;
    userEditedSecondDelivery.current = false;
  }, [noestQuoteSelection]);

  useEffect(() => {
    if (watch("shipping_provider") !== "noest" || !noestWilayas || !shipping.state) return;
    const known = noestWilayas.some((wilaya) => String(wilaya.code) === String(shipping.state));
    if (!known) {
      setValue("shipping.state", "");
      setValue("shipping.wilaya", "");
      setValue("shipping.city", "");
      setValue("selected_commune", "");
      setValue("selected_center", "");
      setValue("shipping.commune", "");
    }
  }, [noestWilayas, shipping.state, watch("shipping_provider"), setValue]);

  useEffect(() => {
    if (watch("shipping_provider") !== "noest" || watch("delivery_type") !== "home" || !noestCommunes) return;
    const selected = watch("selected_commune");
    if (selected && !noestCommunes.some((commune) => commune.name === selected)) {
      setValue("selected_commune", "");
      setValue("shipping.commune", "");
    }
  }, [noestCommunes, shipping.state, watch("delivery_type"), watch("shipping_provider"), setValue]);

  useEffect(() => {
    if (watch("shipping_provider") !== "noest" || watch("delivery_type") !== "stopdesk" || !noestDesks) return;
    const selected = watch("selected_center");
    if (selected && !noestDesks.some((desk) => desk.code === selected)) {
      setValue("selected_center", "");
    }
  }, [noestDesks, shipping.state, watch("delivery_type"), watch("shipping_provider"), setValue]);

  useEffect(() => {
    setValue("first_delivery_cost", deliveryFee);
    // Only set second_delivery_cost if the user hasn't edited it
    if (!userEditedSecondDelivery.current) {
      setValue("second_delivery_cost", deliveryFee);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deliveryFee, noestQuoteSelection, setValue]);

  // After DEV prefill sets wilaya, wait for communes then pick one
  useEffect(() => {
    if (!pendingDevPrefillCommune.current) return;
    const deliverable = (yalidineCommunes || []).filter((c) => c.is_deliverable);
    if (deliverable.length === 0) return;
    const commune = pickRandom(deliverable);
    setValue("selected_commune", String(commune.id));
    setValue("shipping.commune", commune.name);
    pendingDevPrefillCommune.current = false;
  }, [yalidineCommunes, shipping.state, setValue]);

  const prefillWithRandomData = () => {
    const wilaya = pickRandom(cities);
    const name = pickRandom(DEV_PREFILL_NAMES);
    const phone = pickRandom(DEV_PREFILL_PHONES);
    const street = pickRandom(DEV_PREFILL_STREETS);

    setValue("shipping_provider", "yalidine");
    setValue("delivery_type", "home");
    setValue("shipping.full_name", name);
    setValue("shipping.phone_number", phone);
    setValue("shipping.phone_number_2", "");
    setValue("shipping.address", `${street} n°${Math.floor(Math.random() * 200) + 1}`);
    setValue("shipping.state", wilaya.key);
    setValue("shipping.wilaya", wilaya.label);
    setValue("shipping.city", wilaya.label);
    setValue("shipping.comments", "DEV prefill — test order");
    setValue("selected_commune", "");
    setValue("selected_center", "");
    setValue("discount", 0);
    setValue("ship_from_franchise", false);
    setValue("franchise_id", undefined);

    if (allVariants.length > 0) {
      const variant = pickRandom(allVariants);
      setValue("order_items", [
        {
          product_id: variant.product_id,
          product_variant_id: variant.ID,
          quantity: Math.floor(Math.random() * 3) + 1,
          discount: 0,
        },
      ]);
    } else {
      setValue("order_items", []);
    }

    pendingDevPrefillCommune.current = true;
  };

  // Update form when dialog opens with initial values or when props change
  useEffect(() => {
    if (open) {
      if (initialCustomerName) {
        setValue("shipping.full_name", initialCustomerName);
      }
      if (initialCustomerPhone) {
        setValue("shipping.phone_number", initialCustomerPhone);
      }
      if (orderTicketId) {
        setValue("order_ticket_id", orderTicketId);
      }
    } else {
      // Reset form when dialog closes
      form.reset();
      userEditedSecondDelivery.current = false;
      pendingDevPrefillCommune.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialCustomerName, initialCustomerPhone, orderTicketId]);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { mutate: confirmWooCommerceOrderMutation, isPending } = useMutation({
    mutationFn: confirmWooCommerceOrderFromScratch,
    onSuccess: () => {
      toast({
        title: "Order created",
        description: "Order created successfully",
      });
      setOpen(false);
      if (ordersQueryKey) {
        queryClient.invalidateQueries({ queryKey: ordersQueryKey });
      } else {
        queryClient.invalidateQueries({ queryKey: ["orders"] });
      }
      // Also invalidate order tickets if order_ticket_id was provided
      if (orderTicketId) {
        queryClient.invalidateQueries({ queryKey: ["order-tickets"] });
      }
    },
    onError: (err: any) => {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
      console.error("Failed to create order:", err);
    },
  });

  const handleSubmitForm = (data: CreateOrderSchema) => {
    confirmWooCommerceOrderMutation(data);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-[100rem] w-full overflow-y-auto max-h-[90vh]">
        <DialogHeader>
          <div className="flex items-start justify-between gap-2 pr-6">
            <div className="space-y-1.5">
              <DialogTitle>Create New Order</DialogTitle>
              <DialogDescription>
                Fill the details below to create a new Order from scratch.
              </DialogDescription>
            </div>
            {import.meta.env.DEV && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={prefillWithRandomData}
              >
                <Dices className="h-4 w-4" />
                Prefill random
              </Button>
            )}
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={handleSubmit(handleSubmitForm)} className="space-y-4">
            {/* Main sections in a row on desktop, stacked on mobile */}
            <div className="flex flex-col gap-6 xl:flex-row xl:gap-4">
              {/* Shipping Section */}
              <section className="border rounded p-4 flex flex-col gap-4 min-w-[320px] xl:w-1/3">
                <h3 className="font-semibold mb-2">Shipping</h3>
                <div>
                  <FormField
                    control={form.control}
                    name="shipping_provider"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Shipping Provider</FormLabel>
                        <FormControl>
                          <CarrierRadioGroup
                            value={field.value}
                            onChange={field.onChange}
                            idPrefix="scratch-carrier"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                {(watch("shipping_provider") === "yalidine" ||
                  watch("shipping_provider") === "noest") && (
                  <div>
                    <FormField
                      control={form.control}
                      name="delivery_type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Delivery Type</FormLabel>
                          <FormControl>
                            <RadioGroup
                              value={field.value}
                              onValueChange={(val) => field.onChange(val)}
                              className="flex flex-row gap-6 mt-2"
                            >
                              <RadioGroupItem value="home" id="home" />
                              <FormLabel htmlFor="home" className="mr-4">
                                Home
                              </FormLabel>
                              <RadioGroupItem value="stopdesk" id="stopdesk" />
                              <FormLabel htmlFor="stopdesk">
                                Stop Desk
                              </FormLabel>
                            </RadioGroup>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}
                {watch("shipping_provider") === "yalidine" &&
                  watch("delivery_type") === "home" && (
                    <div>
                      <FormField
                        control={form.control}
                        name="selected_commune"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Select Commune</FormLabel>
                            <FormControl>
                              <Select
                                value={field.value}
                                onValueChange={(val) => {
                                  field.onChange(val);
                                  const communeName =
                                    (yalidineCommunes || []).find(
                                      (c) => String(c.id) === val
                                    )?.name || "";
                                  setValue("shipping.commune", communeName);
                                }}
                              >
                                <SelectTrigger className="w-full mt-1">
                                  <SelectValue
                                    placeholder={
                                      communesLoading
                                        ? "Loading..."
                                        : "Select a commune"
                                    }
                                  />
                                </SelectTrigger>
                                <SelectContent>
                                  {communesLoading && (
                                    <div className="p-2 text-muted-foreground">
                                      Loading...
                                    </div>
                                  )}
                                  {communesError && (
                                    <div className="p-2 text-red-500">
                                      Error loading communes
                                    </div>
                                  )}
                                  {!communesLoading &&
                                    !communesError &&
                                    (yalidineCommunes || [])
                                      .sort((a, b) =>
                                        a.name.localeCompare(b.name)
                                      )
                                      .filter((c) => c.is_deliverable)
                                      .map((commune) => (
                                        <SelectItem
                                          key={commune.id}
                                          value={String(commune.id)}
                                        >
                                          {commune.name}
                                        </SelectItem>
                                      ))}
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}
                {watch("shipping_provider") === "yalidine" &&
                  watch("delivery_type") === "stopdesk" && (
                    <FormField
                      control={form.control}
                      name="selected_center"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Select Center</FormLabel>
                          <FormControl>
                            <Select
                              value={field.value}
                              onValueChange={field.onChange}
                            >
                              <SelectTrigger className="w-full mt-1">
                                <SelectValue placeholder="Select a center" />
                              </SelectTrigger>
                              <SelectContent>
                                {(yalidineCenters?.data || []).map((center) => (
                                  <SelectItem
                                    key={center.center_id}
                                    value={String(center.center_id)}
                                  >
                                    {center.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                {watch("shipping_provider") === "noest" &&
                  watch("delivery_type") === "home" && (
                    <FormField
                      control={form.control}
                      name="selected_commune"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>NOEST Commune</FormLabel>
                          <FormControl>
                            <Select
                              value={field.value}
                              onValueChange={(val) => {
                                field.onChange(val);
                                setValue("shipping.commune", val);
                              }}
                            >
                              <SelectTrigger className="w-full mt-1">
                                <SelectValue
                                  placeholder={
                                    noestCommunesLoading
                                      ? "Loading..."
                                      : "Select a commune"
                                  }
                                />
                              </SelectTrigger>
                              <SelectContent>
                                {noestCommunesError && (
                                  <div className="p-2 text-red-500">
                                    Error loading communes
                                  </div>
                                )}
                                {(noestCommunes || [])
                                  .slice()
                                  .sort((a, b) => a.name.localeCompare(b.name))
                                  .map((commune) => (
                                    <SelectItem key={commune.name} value={commune.name}>
                                      {commune.name}
                                    </SelectItem>
                                  ))}
                              </SelectContent>
                            </Select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                {watch("shipping_provider") === "noest" &&
                  watch("delivery_type") === "stopdesk" && (
                    <FormField
                      control={form.control}
                      name="selected_center"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>NOEST Desk</FormLabel>
                          <FormControl>
                            <Select
                              value={field.value}
                              onValueChange={(val) => {
                                field.onChange(val);
                                const desk = (noestDesks || []).find((item) => item.code === val);
                                if (desk) setValue("shipping.commune", desk.name);
                              }}
                            >
                              <SelectTrigger className="w-full mt-1">
                                <SelectValue placeholder="Select a desk" />
                              </SelectTrigger>
                              <SelectContent>
                                {(noestDesks || [])
                                  .slice()
                                  .sort((a, b) => a.name.localeCompare(b.name))
                                  .map((desk) => (
                                    <SelectItem key={desk.code} value={desk.code}>
                                      {desk.name}
                                    </SelectItem>
                                  ))}
                              </SelectContent>
                            </Select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                {watch("shipping_provider") === "noest" && noestFees && (
                  <div className="border rounded p-2 bg-muted/30 text-sm">
                    <div>Home {noestFees.home} DZD</div>
                    <div>Stop desk {noestFees.stopdesk} DZD</div>
                    <div>Return {noestFees.return} DZD</div>
                  </div>
                )}
                {watch("shipping_provider") === "my_companies" && (
                  <>
                    <FormField
                      control={form.control}
                      name="shipping.delivery_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Select Delivery Company</FormLabel>
                          <FormControl>
                            <Select
                              value={field.value ? String(field.value) : ""}
                              onValueChange={(val) =>
                                field.onChange(val ? Number(val) : undefined)
                              }
                            >
                              <SelectTrigger className="w-full mt-1">
                                <SelectValue
                                  placeholder={
                                    deliveryCompaniesLoading
                                      ? "Loading..."
                                      : "Select a delivery company"
                                  }
                                />
                              </SelectTrigger>
                              <SelectContent>
                                {deliveryCompaniesLoading && (
                                  <div className="p-2 text-muted-foreground">
                                    Loading...
                                  </div>
                                )}
                                {deliveryCompaniesError && (
                                  <div className="p-2 text-red-500">
                                    Error loading companies
                                  </div>
                                )}
                                {!deliveryCompaniesLoading &&
                                  !deliveryCompaniesError &&
                                  (deliveryCompaniesData || []).map(
                                    (company) => (
                                      <SelectItem
                                        key={company.ID}
                                        value={String(company.ID)}
                                      >
                                        {company.name}
                                      </SelectItem>
                                    )
                                  )}
                              </SelectContent>
                            </Select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {/* Algerian Cities Select for My Delivery Companies */}
                    <FormField
                      control={form.control}
                      name="shipping.commune"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Select City (Commune)</FormLabel>
                          <FormControl>
                            <Select
                              value={field.value || ""}
                              onValueChange={(val) => field.onChange(val)}
                            >
                              <SelectTrigger className="w-full mt-1">
                                <SelectValue placeholder="Select a city (commune)" />
                              </SelectTrigger>
                              <SelectContent>
                                {algerCities.map((city) => (
                                  <SelectItem key={city.key} value={city.key}>
                                    {city.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}
                {watch("shipping_provider") === "yalidine" &&
                  yalidinePricing && (
                    <div>
                      <Label>Pricing</Label>
                      {(() => {
                        let communePricing: any = null;
                        if (watch("delivery_type") === "home") {
                          communePricing =
                            watch("selected_commune") &&
                            yalidinePricing.per_commune
                              ? yalidinePricing.per_commune[
                                  String(watch("selected_commune"))
                                ]
                              : undefined;
                        } else if (
                          watch("delivery_type") === "stopdesk" &&
                          yalidineCenters &&
                          watch("selected_center")
                        ) {
                          const center = (yalidineCenters.data || []).find(
                            (c) =>
                              String(c.center_id) === watch("selected_center")
                          );
                          if (
                            center &&
                            center.commune_id &&
                            yalidinePricing.per_commune
                          ) {
                            communePricing =
                              yalidinePricing.per_commune[
                                String(center.commune_id)
                              ];
                          }
                        }
                        return communePricing ? (
                          <div className="border rounded p-2 bg-muted/30">
                            <div className="font-medium mb-1">
                              {communePricing.commune_name}
                            </div>
                            <table className="text-sm w-full">
                              <thead>
                                <tr>
                                  <th className="text-left">Type</th>
                                  <th className="text-left">Home</th>
                                  <th className="text-left">Desk</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td>Express</td>
                                  <td>
                                    {communePricing.express_home !== null
                                      ? new Intl.NumberFormat("en-US", {
                                          style: "currency",
                                          currency: "DZD",
                                        }).format(communePricing.express_home)
                                      : "-"}
                                  </td>
                                  <td>
                                    {communePricing.express_desk !== null
                                      ? new Intl.NumberFormat("en-US", {
                                          style: "currency",
                                          currency: "DZD",
                                        }).format(communePricing.express_desk)
                                      : "-"}
                                  </td>
                                </tr>
                                <tr>
                                  <td>Economic</td>
                                  <td>
                                    {communePricing.economic_home !== null
                                      ? new Intl.NumberFormat("en-US", {
                                          style: "currency",
                                          currency: "DZD",
                                        }).format(communePricing.economic_home)
                                      : "-"}
                                  </td>
                                  <td>
                                    {communePricing.economic_desk !== null
                                      ? new Intl.NumberFormat("en-US", {
                                          style: "currency",
                                          currency: "DZD",
                                        }).format(communePricing.economic_desk)
                                      : "-"}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                              <div>
                                Retour Fee:{" "}
                                <span className="font-medium">
                                  {new Intl.NumberFormat("en-US", {
                                    style: "currency",
                                    currency: "DZD",
                                  }).format(yalidinePricing.retour_fee)}
                                </span>
                              </div>
                              <div>
                                COD %:{" "}
                                <span className="font-medium">
                                  {yalidinePricing.cod_percentage}%
                                </span>
                              </div>
                              <div>
                                Insurance %:{" "}
                                <span className="font-medium">
                                  {yalidinePricing.insurance_percentage}%
                                </span>
                              </div>
                              <div>
                                Oversize Fee:{" "}
                                <span className="font-medium">
                                  {new Intl.NumberFormat("en-US", {
                                    style: "currency",
                                    currency: "DZD",
                                  }).format(yalidinePricing.oversize_fee)}
                                </span>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs text-muted-foreground">
                            No pricing found for this{" "}
                            {watch("delivery_type") === "home"
                              ? "commune"
                              : "center"}
                            .
                          </div>
                        );
                      })()}
                    </div>
                  )}
              </section>
              {/* Customer/Order Info Section */}
              <div className="space-y-4 border rounded p-4 min-w-[320px] xl:w-1/3">
                <FormField
                  control={form.control}
                  name="shipping.full_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl>
                        <Input {...field} required />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="shipping.phone_number"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number</FormLabel>
                      <FormControl>
                        <Input {...field} required />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="shipping.phone_number_2"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number 2</FormLabel>
                      <FormControl>
                        <Input {...field}  />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="shipping.address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address</FormLabel>
                      <FormControl>
                        <Input {...field} required />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div>
                  <Combobox
                    items={
                      watch("shipping_provider") === "noest"
                        ? (noestWilayas || []).map((wilaya) => ({
                            value: String(wilaya.code),
                            label: wilaya.name,
                          }))
                        : cities.map((city) => ({
                            value: city.key,
                            label: city.label,
                          }))
                    }
                    value={shipping.state}
                    onChange={(value: string) => {
                      setValue("shipping.state", value);
                      const wilayaName =
                        watch("shipping_provider") === "noest"
                          ? (noestWilayas || []).find((wilaya) => String(wilaya.code) === value)?.name || ""
                          : cities.find((c) => c.key === value)?.label || "";
                      setValue("shipping.wilaya", wilayaName);
                      setValue("shipping.city", wilayaName);
                    }}
                    placeholder="Select a wilaya"
                    label="State"
                    searchPlaceholder="Search wilaya..."
                  />
                </div>
                <FormField
                  control={form.control}
                  name="shipping.comments"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Client Comments</FormLabel>
                      <FormControl>
                        <Textarea {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="flex flex-col gap-4 flex-1 min-w-[340px] xl:w-1/3">
                <FranchiseOrderFulfillmentSection
                  form={form}
                  companyId={company.ID}
                  franchises={franchises}
                  open={open}
                  lineItems={orderItems.map((item) => ({
                    product_variant_id: item.product_variant_id,
                    quantity: item.quantity,
                    label:
                      allVariants.find((v) => v.ID === item.product_variant_id)
                        ?.qr_code || undefined,
                  }))}
                />
                {/* Order Items Table Section */}
                <div className="space-y-4 border rounded p-4 flex flex-col">
                <Label>Order Items</Label>
                <ol className="flex flex-col gap-2">
                  {orderItems.length === 0 && (
                    <li className="text-muted-foreground">No items yet.</li>
                  )}
                  {orderItems.map((item, idx) => (
                    <li key={idx}>
                      {idx + 1}.{" "}
                      {allVariants.find((v) => v.ID === item.product_variant_id)
                        ?.qr_code || "(Select variant)"}{" "}
                      ({item.quantity} x{" "}
                      {new Intl.NumberFormat("en-US", {
                        style: "currency",
                        currency: "DZD",
                      }).format(getVariantCost(item.product_variant_id))}
                      )
                    </li>
                  ))}
                </ol>
                <div className="overflow-x-auto flex-1 flex flex-col min-h-0">
                  <div className="flex-1 min-h-0 max-h-52 overflow-y-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Product Variant</TableHead>
                          <TableHead>Quantity</TableHead>
                          <TableHead>Price</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {orderItems.map((item, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="min-w-[200px]">
                              <ProductVariantCombobox
                                variants={allVariants}
                                value={item.product_variant_id}
                                onChange={(variantId) => {
                                  const selectedVariant = allVariants.find(
                                    (v) => v.ID === variantId
                                  );
                                  setValue(
                                    `order_items.${idx}.product_variant_id`,
                                    variantId ?? 0
                                  );
                                  setValue(
                                    `order_items.${idx}.product_id`,
                                    selectedVariant?.product_id ?? 0
                                  );
                                  setValue("franchise_id", undefined);
                                  setValue("shipping.from_wilaya_id", undefined);
                                  setValue("shipping.from_wilaya_name", "");
                                }}
                                key={`variant-combobox-${idx}`}
                                error={
                                  errors.order_items?.[idx]?.product_variant_id
                                    ?.message
                                }
                                extraText={inventoryData?.data?.items
                                  .find(
                                    (i) =>
                                      i.product_variant_id ===
                                      item.product_variant_id
                                  )
                                  ?.quantity.toString()}
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min={1}
                                value={item.quantity}
                                onChange={(e) => {
                                  const quantity = Number(e.target.value);
                                  setValue(
                                    `order_items.${idx}.quantity`,
                                    quantity
                                  );
                                }}
                              />
                            </TableCell>
                            <TableCell>
                              {getVariantCost(item.product_variant_id) *
                                item.quantity}
                            </TableCell>
                            <TableCell>
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() => {
                                  setValue(
                                    "order_items",
                                    orderItems.filter((_, i) => i !== idx)
                                  );
                                }}
                              >
                                Remove
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-2"
                    onClick={() =>
                      setValue("order_items", [
                        ...orderItems,
                        {
                          product_id: 0,
                          product_variant_id: 0,
                          discount: 0,
                          quantity: 1,
                        },
                      ])
                    }
                  >
                    Add Item
                  </Button>
                </div>
                {/* Summary area below the table */}
                <div className="mt-4 p-4 bg-muted/40 rounded flex flex-col gap-2">
                  {(() => {
                    const applyDjezzy = Boolean(watch("apply_djezzy_discount"));
                    const nonPromoSubtotal = computeOrderNonPromoSubtotal(
                      orderItems,
                      (vid) =>
                        inventoryData?.data?.items?.find(
                          (i) => i.product_variant_id === vid
                        )?.product
                    );
                    const djezzyDiscount = applyDjezzy
                      ? computeDjezzyDiscount(nonPromoSubtotal).discount
                      : 0;
                    const goodsTotal = orderItems.reduce(
                      (sum, item) =>
                        sum + getVariantCost(item.product_variant_id) * item.quantity,
                      0
                    );
                    const couponDiscount = couponDiscountOn(goodsTotal);
                    return (
                      <>
                        {!couponCode && (
                          <DjezzyStudentDiscountControl
                            phone={watch("shipping.phone_number")}
                            secondaryPhone={watch("shipping.phone_number_2")}
                            nonPromoSubtotal={nonPromoSubtotal}
                            applied={applyDjezzy}
                            onAppliedChange={(val) =>
                              setValue("apply_djezzy_discount", val)
                            }
                          />
                        )}
                        <FidelityCouponControl
                          companyId={company.ID}
                          code={couponCode}
                          discount={couponDiscount}
                          purchaseTotal={goodsTotal}
                          conflict={
                            applyDjezzy || (discount || 0) !== 0
                              ? "Remove the other discounts to use a coupon."
                              : null
                          }
                          onCodeChange={(code) => setValue("fidelity_coupon_code", code)}
                        />
                        <div className="flex justify-between items-center">
                          <span className="font-semibold">Products Total</span>
                          <span className="font-semibold">
                            {new Intl.NumberFormat("en-US", {
                              style: "currency",
                              currency: "DZD",
                            }).format(
                              orderItems.reduce(
                                (sum, item) =>
                                  sum +
                                  getVariantCost(item.product_variant_id) *
                                    item.quantity,
                                0
                              )
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>Delivery Fee</span>
                          <FormField
                            control={form.control}
                            name="first_delivery_cost"
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <input type="hidden" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="second_delivery_cost"
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <input
                                    type="number"
                                    className="max-w-[120px] text-right border rounded px-2 py-1 bg-background"
                                    value={field.value}
                                    onChange={(e) => {
                                      userEditedSecondDelivery.current = true;
                                      field.onChange(Number(e.target.value));
                                    }}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        {applyDjezzy && djezzyDiscount > 0 && (
                          <div className="flex justify-between items-center text-emerald-600 font-medium">
                            <span>Djezzy Student (-30%)</span>
                            <span>
                              -{new Intl.NumberFormat("en-US", {
                                style: "currency",
                                currency: "DZD",
                              }).format(djezzyDiscount)}
                            </span>
                          </div>
                        )}
                        <FidelityDiscountRow code={couponCode} discount={-couponDiscount} />
                        <div className="flex justify-between items-center">
                          <span>Discount</span>
                          <FormField
                            control={form.control}
                            name="discount"
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <Input
                                    type="number"
                                    min={0}
                                    {...field}
                                    disabled={Boolean(couponCode)}
                                    onChange={(e) =>
                                      field.onChange(Number(e.target.value))
                                    }
                                    className="max-w-[120px] text-right"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="flex justify-between items-center text-lg font-bold mt-2">
                          <span>Total</span>
                          <span>
                            {(() => {
                              let productsTotal = orderItems.reduce(
                                (sum, item) =>
                                  sum +
                                  getVariantCost(item.product_variant_id) *
                                    item.quantity,
                                0
                              );
                              // Use only the value of second_delivery_cost for the delivery part of the total
                              const secondDeliveryCost = watch(
                                "second_delivery_cost"
                              );
                              const total =
                                productsTotal +
                                (secondDeliveryCost || 0) -
                                (discount || 0) -
                                djezzyDiscount -
                                couponDiscount;
                              setValue("total", total);
                              return new Intl.NumberFormat("en-US", {
                                style: "currency",
                                currency: "DZD",
                              }).format(Math.max(total, 0));
                            })()}
                            <input type="hidden" {...form.register("total")} />
                          </span>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
            </div>
            {errors && (
              <div className="text-red-500 text-sm">{errors.root?.message}</div>
            )}
            <DialogFooter>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Creating..." : "Create Order"}
              </Button>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default CreateOrderFromScratchDialog;

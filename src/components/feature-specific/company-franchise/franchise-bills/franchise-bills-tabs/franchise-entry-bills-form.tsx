import { RootState } from "@/app/store";
import MakeBillTile from "@/components/feature-specific/company-franchises/make-bill-tile";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { BillItem, ExitBill } from "@/models/data/bill.model";
import { CreateEntryBillSchema, createEntryBillSchema } from "@/schemas/bill";
import {
  createFranchiseEntryBill,
  getFranchiseInventory,
} from "@/services/franchise-service";
import { processBarcode } from "@/utils/process-barcode";
import { sortByQrCode } from "@/utils/sort-by-qr-code";
import {
  validateExtraEntryExitBill,
  validateMissingEntryExitBill,
} from "@/utils/validate-entry-exit-bill";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Barcode, PackageCheck, Scan } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useSelector } from "react-redux";
import FranchiseExtraEntryBillDialog from "./franchise-extra-entry-bill-dialog";
import FranchiseMissingEntryBillDialog from "./franchise-missing-entry-bill-dialog";

interface Props {
  bill: ExitBill;
}

function variantLabel(item: {
  product_variant?: {
    qr_code?: string;
    color?: string;
    size?: number;
    product?: { name?: string };
  };
}) {
  const pv = item.product_variant;
  if (pv?.product?.name) {
    return [pv.product.name, pv.color, pv.size]
      .filter((part) => part !== undefined && part !== null && part !== "")
      .join(" — ");
  }
  return pv?.qr_code ?? "Unknown";
}

export default function ({ bill }: Props) {
  const franchise = useSelector(
    (state: RootState) => state.franchise.franchise
  );
  if (!franchise) return;
  const [open, setOpen] = useState(false);
  const [missingOpen, setMissingOpen] = useState(false);
  const [missingItems, setMissingItems] = useState<BillItem[]>([]);
  const [extraOpen, setExtraOpen] = useState(false);
  const [extraItems, setExtraItems] = useState<BillItem[]>([]);
  const [input, setInput] = useState("");
  const [billItems, setBillItems] = useState<Array<BillItem>>([]);
  const { toast } = useToast();
  const { data: inventory } = useQuery({
    queryKey: ["inventory"],
    queryFn: () => getFranchiseInventory(franchise.ID),
    enabled: !!franchise,
  });
  const queryClient = useQueryClient();
  const { mutate: createEntryBillMutation, isPending } = useMutation({
    mutationFn: createFranchiseEntryBill,
    onSuccess: (response) => {
      const isPendingApproval = response.status === "pending_approval";
      toast({
        title: isPendingApproval
          ? "Bill Issue Submitted — Approval Required"
          : "Entry Bill Created",
        description: isPendingApproval
          ? "The franchise is paused until administration approves the bill issue. Contact 0770796679 on WhatsApp."
          : "Entry Bill was created successfully",
        variant: isPendingApproval ? "destructive" : "default",
      });
      setOpen(false);
      setBillItems([]);

      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["franchise-entry-bills"] });
      queryClient.invalidateQueries({ queryKey: ["franchise-exit-bills"] });
      queryClient.invalidateQueries({ queryKey: ["bill-issue-lock-status"] });
    },
    onError: (error) => {
      toast({
        title: "Error creating entry bill",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const form = useForm<CreateEntryBillSchema>({
    resolver: zodResolver(createEntryBillSchema),
    defaultValues: {
      exit_bill_id: bill.ID,
      bill_items: [],
      missing_items: [],
      extra_items: [],
      broken_items: [],
    },
  });

  const remainingItems = useMemo(() => {
    const items = bill.bill_items
      .map((exitItem) => {
        const checked =
          billItems.find(
            (c) => c.product_variant_id === exitItem.product_variant_id
          )?.quantity ?? 0;
        const remaining = exitItem.quantity - checked;
        return { exitItem, remaining };
      })
      .filter(({ remaining }) => remaining > 0);
    return sortByQrCode(items, ({ exitItem }) => exitItem.product_variant?.qr_code);
  }, [bill.bill_items, billItems]);

  const remainingUnits = useMemo(
    () => remainingItems.reduce((sum, r) => sum + r.remaining, 0),
    [remainingItems]
  );
  const checkingUnits = useMemo(
    () => billItems.reduce((sum, i) => sum + i.quantity, 0),
    [billItems]
  );

  //! ENTRY BILL SHOULD ACCEPT ONLY BARCODES OF BILL'S VARIANTS
  const barcodes: string[] =
    bill.bill_items.map((item) => item.product_variant?.qr_code ?? "") ?? [];
  const myProcessBarcode = () =>
    processBarcode({
      inventory: inventory!,
      input,
      billItems,
      setBillItems,
      toast,
      setInput,
      barcodes,
      franchise: franchise!,
    });

  useEffect(() => {
    let timeout: NodeJS.Timeout | undefined;

    const handleKeyPress = (e: any) => {
      if (e.key === "Enter") {
        e.preventDefault();
        myProcessBarcode();
      }
    };

    window.addEventListener("keypress", handleKeyPress);

    timeout = setTimeout(() => {
      if (input.length > 0) {
        myProcessBarcode();
      }
    }, 1000);

    return () => {
      window.removeEventListener("keypress", handleKeyPress);
      if (timeout) clearTimeout(timeout);
    };
  }, [input]);

  const handleInputChange = (e: any) => {
    setInput(e.target.value);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant={"ghost"}
          className="text-blue-500 pl-2"
          disabled={isPending}
        >
          <PackageCheck />
          Make Entry Bill
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[95vw] sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle className="flex gap-2 items-center">
            <PackageCheck /> Make Entry Bill EXB-{bill.ID}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <span className="flex gap-2 items-center text-sm text-muted-foreground">
            <Scan className="h-4 w-4" />
            <Barcode className="h-4 w-4" />
            Scan barcodes to verify items. Any mismatch creates a bill issue
            that pauses the franchise until administration approves it.
          </span>

          <Input
            value={input}
            onChange={handleInputChange}
            placeholder="Scan barcode..."
            className="w-full"
            autoFocus
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-h-[320px]">
            <div className="flex flex-col gap-2 border rounded-md p-3">
              <h3 className="font-semibold text-sm">
                Remaining ({remainingItems.length} variants, {remainingUnits}{" "}
                units)
              </h3>
              <ScrollArea className="h-[300px]">
                <ul className="flex flex-col gap-2 pr-2">
                  {remainingItems.length === 0 ? (
                    <li className="text-sm text-muted-foreground">
                      All declared items checked
                    </li>
                  ) : (
                    remainingItems.map(({ exitItem, remaining }) => (
                      <li
                        key={exitItem.product_variant_id}
                        className="flex justify-between items-center gap-2 rounded border px-3 py-2 text-sm"
                      >
                        <span className="truncate">
                          {variantLabel(exitItem)}
                        </span>
                        <span className="shrink-0 font-medium">
                          Qty: {remaining}
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              </ScrollArea>
            </div>

            <div className="flex flex-col gap-2 border rounded-md p-3">
              <h3 className="font-semibold text-sm">
                Checked ({billItems.length} variants, {checkingUnits} units)
              </h3>
              <ScrollArea className="h-[300px] pr-2">
                {billItems.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Scan items to start checking
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {sortByQrCode(
                      billItems,
                      (billItem) =>
                        inventory?.data?.items.find(
                          (e) =>
                            e.product_variant?.ID == billItem.product_variant_id
                        )?.product_variant?.qr_code || billItem.qr_code
                    ).map((billItem) => (
                      <MakeBillTile
                        key={billItem.product_variant_id}
                        billItem={billItem}
                        billItems={billItems}
                        setBillItems={setBillItems}
                        items={inventory?.data?.items ?? []}
                        franchise={franchise!}
                      />
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant={"outline"}
            onClick={() => {
              setBillItems([]);
              setOpen(false);
            }}
          >
            Cancel
          </Button>
          <Button
            disabled={isPending}
            onClick={() => {
              form.setValue(
                "bill_items",
                billItems.map((item) => ({
                  product_variant_id: item.product_variant_id,
                  quantity: item.quantity,
                }))
              );

              const a = validateMissingEntryExitBill({
                entryItems: billItems,
                exitItems: bill.bill_items,
              });
              if (a.length > 0) {
                setMissingItems(a);
                setMissingOpen(true);
              }

              const b = validateExtraEntryExitBill({
                entryItems: billItems,
                exitItems: bill.bill_items,
              });
              if (b.length > 0) {
                setExtraItems(b);
                setExtraOpen(true);
                form.setValue(
                  "extra_items",
                  b.map((item) => ({
                    product_variant_id: item.product_variant_id,
                    quantity: item.quantity,
                  }))
                );
              }
              if (a.length === 0 && b.length === 0) {
                createEntryBillMutation(form.getValues());
              }
            }}
          >
            {remainingItems.length === 0
              ? "Save Entry Bill"
              : "Submit With Issue"}
          </Button>
        </DialogFooter>
      </DialogContent>
      <FranchiseMissingEntryBillDialog
        missingItems={missingItems}
        open={missingOpen}
        primaryForm={form}
        setOpen={setMissingOpen}
        setPrimaryFormOpen={setOpen}
        submitMutation={createEntryBillMutation}
      />
      <FranchiseExtraEntryBillDialog
        extraItems={extraItems}
        open={extraOpen}
        setOpen={setExtraOpen}
        setPrimaryFormOpen={setOpen}
        primaryForm={form}
        submitMutation={
          extraItems.length > 0 && missingItems.length == 0
            ? createEntryBillMutation
            : undefined
        }
      />
    </Dialog>
  );
}

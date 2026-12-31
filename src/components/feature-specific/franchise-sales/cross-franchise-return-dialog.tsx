import { RootState } from "@/app/store";
import { FidelityReturnPreview } from "@/components/feature-specific/fidelity/fidelity-return-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { CrossFranchiseSale } from "@/models/data/return.model";
import { getFranchiseInventory } from "@/services/franchise-service";
import {
  createFranchiseReturnSale,
  lookupCrossFranchiseSales,
} from "@/services/return-service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftRight, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useSelector } from "react-redux";

const fmtDZD = (v: number) =>
  new Intl.NumberFormat("en-DZ", {
    style: "currency",
    currency: "DZD",
    maximumFractionDigits: 0,
  }).format(v);

type SelectedExchangeLine = {
  product_variant_id: number;
  label: string;
  price: number;
  available: number;
  quantity: number;
  discount: number;
};

export function CrossFranchiseReturnDialog() {
  const franchise = useSelector(
    (state: RootState) => state.franchise.franchise
  );
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<CrossFranchiseSale[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedSale, setSelectedSale] = useState<CrossFranchiseSale | null>(
    null
  );

  // Return form state
  const [returnQtyMap, setReturnQtyMap] = useState<Record<number, number>>({});
  const [exchangeLines, setExchangeLines] = useState<SelectedExchangeLine[]>(
    []
  );
  const [exchangeVariantPick, setExchangeVariantPick] = useState<string>("");
  const [exchangeDiscount, setExchangeDiscount] = useState<number>(0);
  const [returnCost, setReturnCost] = useState<number>(0);
  const [reason, setReason] = useState<string>("");
  const [comment, setComment] = useState<string>("");

  const { data: invData } = useQuery({
    queryKey: ["inventory", "franchise", franchise?.ID],
    queryFn: () => getFranchiseInventory(franchise!.ID),
    enabled: Boolean(open && selectedSale && franchise?.ID),
  });

  const availableInventoryItems = useMemo(() => {
    const items = invData?.data?.items ?? [];
    return items.filter((it) => it.quantity > 0);
  }, [invData]);

  const resetAll = () => {
    setSearchQuery("");
    setResults(null);
    setSelectedSale(null);
    setReturnQtyMap({});
    setExchangeLines([]);
    setExchangeVariantPick("");
    setExchangeDiscount(0);
    setReturnCost(0);
    setReason("");
    setComment("");
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setIsSearching(true);
    try {
      const res = await lookupCrossFranchiseSales(q);
      setResults(res.data ?? []);
    } catch (err) {
      toast({
        title: "Lookup failed",
        description:
          err instanceof Error ? err.message : "Could not search sales",
        variant: "destructive",
      });
    } finally {
      setIsSearching(false);
    }
  };

  const chooseSale = (sale: CrossFranchiseSale) => {
    setSelectedSale(sale);
    const initial: Record<number, number> = {};
    for (const it of sale.items) {
      initial[it.product_variant_id] = 0;
    }
    setReturnQtyMap(initial);
    setExchangeLines([]);
    setExchangeDiscount(0);
    setReturnCost(0);
    setReason("");
    setComment("");
  };

  const addExchangeLine = () => {
    const pvId = Number(exchangeVariantPick);
    if (!pvId) return;
    const invItem = availableInventoryItems.find(
      (x) => x.product_variant_id === pvId
    );
    if (!invItem) return;
    if (exchangeLines.some((l) => l.product_variant_id === pvId)) return;

    const label = [
      invItem.product?.name ?? invItem.name,
      invItem.product_variant?.color,
      invItem.product_variant?.size,
      invItem.product_variant?.qr_code,
    ]
      .filter(Boolean)
      .join(" · ");

    setExchangeLines((prev) => [
      ...prev,
      {
        product_variant_id: pvId,
        label,
        price: invItem.product?.price ?? 0,
        available: invItem.quantity,
        quantity: 1,
        discount: 0,
      },
    ]);
    setExchangeVariantPick("");
  };

  const returnItemsPayload = useMemo(() => {
    if (!selectedSale) return [];
    return selectedSale.items
      .map((it) => ({
        product_variant_id: it.product_variant_id,
        quantity: returnQtyMap[it.product_variant_id] ?? 0,
      }))
      .filter((x) => x.quantity > 0);
  }, [selectedSale, returnQtyMap]);

  const returnAmount = useMemo(() => {
    if (!selectedSale) return 0;
    return selectedSale.items.reduce((sum, it) => {
      const qty = returnQtyMap[it.product_variant_id] ?? 0;
      return sum + (it.price - it.discount) * qty;
    }, 0);
  }, [selectedSale, returnQtyMap]);

  const exchangeAmount = useMemo(
    () =>
      exchangeLines.reduce(
        (sum, l) => sum + (l.price - l.discount) * l.quantity,
        0
      ),
    [exchangeLines]
  );

  const returnTotalEstimate = selectedSale
    ? returnAmount +
      returnCost -
      (selectedSale.discount - (selectedSale.fidelity_discount || 0))
    : 0;
  const isExchange = exchangeLines.length > 0;
  const exchangeDiffEstimate =
    exchangeAmount - exchangeDiscount - returnTotalEstimate;

  const submitMutation = useMutation({
    mutationFn: () => {
      if (!selectedSale) throw new Error("No sale selected");
      return createFranchiseReturnSale({
        sale_id: selectedSale.id,
        reason: reason.trim(),
        type: isExchange ? "exchange" : "return",
        comment: comment.trim(),
        cost: returnCost,
        return_items: returnItemsPayload,
        exchange_items: exchangeLines.map((l) => ({
          product_variant_id: l.product_variant_id,
          quantity: l.quantity,
          discount: l.discount,
        })),
        exchange_discount: exchangeDiscount,
      });
    },
    onSuccess: () => {
      toast({
        title: isExchange
          ? "Inter-franchise exchange completed"
          : "Inter-franchise return completed",
        description:
          "Your inventory and franchise settlement ledger have been updated.",
      });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["franchise-returns"] });
      queryClient.invalidateQueries({ queryKey: ["franchise-exchanges"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-items"] });
      queryClient.invalidateQueries({
        queryKey: ["franchise-woo-refund-ledger"],
      });
      setOpen(false);
      resetAll();
    },
    onError: (err: Error) => {
      toast({
        title: "Could not complete request",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  if (!franchise) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) resetAll();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <ArrowLeftRight className="h-4 w-4" />
          Cross-Franchise Return
        </Button>
      </DialogTrigger>

      <DialogContent className="flex max-h-[90vh] max-w-[95vw] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="shrink-0 border-b px-6 py-4">
          <DialogTitle className="flex items-center gap-2">
            <ArrowLeftRight className="h-5 w-5 text-sky-600" />
            Cross-Franchise Return / Exchange
          </DialogTitle>
          <DialogDescription>
            Return or exchange an item sold at another franchise in the same
            company. Stock moves in <strong>{franchise.name}</strong> and the
            cash difference settles with the company ledger.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
          {!selectedSale ? (
            <>
              <form onSubmit={handleSearch} className="flex gap-2">
                <Input
                  placeholder="Enter Sale ID (e.g. 1234) or customer phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Button
                  type="submit"
                  disabled={isSearching || !searchQuery.trim()}
                >
                  <Search className="mr-1.5 h-4 w-4" />
                  {isSearching ? "Searching..." : "Search"}
                </Button>
              </form>

              {results !== null && results.length === 0 && (
                <p className="rounded-md border p-4 text-center text-sm text-muted-foreground">
                  No sales from other franchises matched "{searchQuery}".
                </p>
              )}

              {results && results.length > 0 && (
                <div className="space-y-2.5">
                  {results.map((sale) => {
                    const anyReturnable = sale.items.some(
                      (i) => i.remaining_quantity > 0
                    );
                    return (
                      <div
                        key={sale.id}
                        className="rounded-lg border p-3.5 text-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold">
                              S-{sale.id}
                            </span>
                            <Badge variant="outline">
                              {sale.origin_franchise_name ||
                                `Franchise #${sale.origin_franchise_id}`}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {new Date(sale.created_at).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-semibold">
                              {fmtDZD(sale.total)}
                            </span>
                            <Button
                              size="sm"
                              disabled={!anyReturnable}
                              onClick={() => chooseSale(sale)}
                            >
                              {anyReturnable ? "Select" : "Fully returned"}
                            </Button>
                          </div>
                        </div>
                        <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                          {sale.items.map((it) => (
                            <div
                              key={it.product_variant_id}
                              className="flex justify-between"
                            >
                              <span>
                                {[it.product_name, it.color, it.size, it.qr_code]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                              <span>
                                Sold {it.sold_quantity} · Remaining{" "}
                                <strong className="text-foreground">
                                  {it.remaining_quantity}
                                </strong>
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/40 p-3 text-sm">
                <div>
                  <span className="font-semibold">S-{selectedSale.id}</span>{" "}
                  from{" "}
                  <Badge variant="outline">
                    {selectedSale.origin_franchise_name ||
                      `Franchise #${selectedSale.origin_franchise_id}`}
                  </Badge>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedSale(null)}
                >
                  Change sale
                </Button>
              </div>

              {/* Return items */}
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Items to return</Label>
                <div className="space-y-2">
                  {selectedSale.items.map((it) => (
                    <div
                      key={it.product_variant_id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-medium">
                          {[it.product_name, it.color, it.size]
                            .filter(Boolean)
                            .join(" · ")}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {it.qr_code} · {fmtDZD(it.price - it.discount)} · Max
                          returnable: {it.remaining_quantity}
                        </div>
                      </div>
                      <Input
                        type="number"
                        min={0}
                        max={it.remaining_quantity}
                        step={1}
                        disabled={it.remaining_quantity === 0}
                        value={returnQtyMap[it.product_variant_id] ?? 0}
                        onChange={(e) => {
                          const raw = Math.max(
                            0,
                            Math.min(
                              it.remaining_quantity,
                              Math.trunc(Number(e.target.value) || 0)
                            )
                          );
                          setReturnQtyMap((prev) => ({
                            ...prev,
                            [it.product_variant_id]: raw,
                          }));
                        }}
                        className="w-24 text-right"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Exchange items from Franchise B */}
              <div className="space-y-2">
                <Label className="text-sm font-semibold">
                  Exchange items from {franchise.name} (optional)
                </Label>
                <div className="flex gap-2">
                  <Select
                    value={exchangeVariantPick}
                    onValueChange={setExchangeVariantPick}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select an in-stock item to give..." />
                    </SelectTrigger>
                    <SelectContent>
                      {availableInventoryItems.map((it) => (
                        <SelectItem
                          key={it.product_variant_id}
                          value={String(it.product_variant_id)}
                        >
                          {[
                            it.product?.name ?? it.name,
                            it.product_variant?.color,
                            it.product_variant?.size,
                          ]
                            .filter(Boolean)
                            .join(" · ")}{" "}
                          (qty: {it.quantity} · {fmtDZD(it.product?.price ?? 0)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={addExchangeLine}
                    disabled={!exchangeVariantPick}
                  >
                    <Plus className="mr-1 h-4 w-4" />
                    Add
                  </Button>
                </div>

                {exchangeLines.length > 0 && (
                  <div className="space-y-2">
                    {exchangeLines.map((line) => (
                      <div
                        key={line.product_variant_id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2.5 text-sm"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-medium">
                            {line.label}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {fmtDZD(line.price)} · In stock: {line.available}
                          </div>
                        </div>
                        <Input
                          type="number"
                          min={1}
                          max={line.available}
                          value={line.quantity}
                          onChange={(e) => {
                            const qty = Math.max(
                              1,
                              Math.min(
                                line.available,
                                Math.trunc(Number(e.target.value) || 1)
                              )
                            );
                            setExchangeLines((prev) =>
                              prev.map((x) =>
                                x.product_variant_id === line.product_variant_id
                                  ? { ...x, quantity: qty }
                                  : x
                              )
                            );
                          }}
                          className="w-20 text-right"
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="text-red-600"
                          onClick={() =>
                            setExchangeLines((prev) =>
                              prev.filter(
                                (x) =>
                                  x.product_variant_id !==
                                  line.product_variant_id
                              )
                            )
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <div className="flex items-center justify-end gap-2 text-sm">
                      <Label htmlFor="cf-exch-discount">
                        Exchange discount
                      </Label>
                      <Input
                        id="cf-exch-discount"
                        type="number"
                        min={0}
                        value={exchangeDiscount}
                        onChange={(e) =>
                          setExchangeDiscount(
                            Math.max(0, Math.trunc(Number(e.target.value) || 0))
                          )
                        }
                        className="w-28 text-right"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="cf-reason">Reason</Label>
                  <Input
                    id="cf-reason"
                    placeholder="e.g. Wrong size, defective..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cf-cost">Return fee / cost (DZD)</Label>
                  <Input
                    id="cf-cost"
                    type="number"
                    min={0}
                    value={returnCost}
                    onChange={(e) =>
                      setReturnCost(
                        Math.max(0, Math.trunc(Number(e.target.value) || 0))
                      )
                    }
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cf-comment">Comment (optional)</Label>
                <Textarea
                  id="cf-comment"
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </div>

              <FidelityReturnPreview
                companyId={franchise.company_id}
                saleId={selectedSale.id}
                values={{
                  return_items: returnItemsPayload,
                  cost: returnCost,
                  exchange_items: exchangeLines.map((l) => ({
                    product_variant_id: l.product_variant_id,
                    quantity: l.quantity,
                    discount: l.discount,
                  })),
                  exchange_discount: exchangeDiscount,
                }}
                enabled={returnItemsPayload.length > 0}
              />

              {/* Settlement preview */}
              {returnItemsPayload.length > 0 && (
                <div className="rounded-md border border-sky-200 bg-sky-50/70 p-3 text-sm dark:border-sky-800 dark:bg-sky-950/30">
                  <div className="font-semibold text-sky-900 dark:text-sky-200">
                    Company ↔ {franchise.name} Settlement Preview
                  </div>
                  {!isExchange ? (
                    <p className="mt-1 text-xs text-sky-800 dark:text-sky-300">
                      Refund to customer:{" "}
                      <strong>{fmtDZD(Math.max(0, returnTotalEstimate))}</strong>{" "}
                      → ledger credits{" "}
                      <strong>+{fmtDZD(Math.max(0, returnTotalEstimate))}</strong>{" "}
                      to {franchise.name}.
                    </p>
                  ) : exchangeDiffEstimate > 0 ? (
                    <p className="mt-1 text-xs text-sky-800 dark:text-sky-300">
                      Customer pays{" "}
                      <strong>{fmtDZD(exchangeDiffEstimate)}</strong> → ledger
                      debits <strong>-{fmtDZD(exchangeDiffEstimate)}</strong>{" "}
                      from {franchise.name}.
                    </p>
                  ) : exchangeDiffEstimate < 0 ? (
                    <p className="mt-1 text-xs text-sky-800 dark:text-sky-300">
                      Customer receives{" "}
                      <strong>{fmtDZD(-exchangeDiffEstimate)}</strong> → ledger
                      credits <strong>+{fmtDZD(-exchangeDiffEstimate)}</strong>{" "}
                      to {franchise.name}.
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-sky-800 dark:text-sky-300">
                      Even exchange — no cash settlement entry needed.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="shrink-0 border-t px-6 py-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
          >
            Close
          </Button>
          {selectedSale && (
            <Button
              type="button"
              disabled={
                returnItemsPayload.length === 0 || submitMutation.isPending
              }
              onClick={() => submitMutation.mutate()}
            >
              {submitMutation.isPending
                ? "Processing..."
                : isExchange
                  ? "Complete Exchange"
                  : "Complete Return"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

import {
  DialogIconTile,
  glassDialogContent,
  glassDialogFooter,
  glassDialogHeaderBase,
  glassSurface,
} from "@/components/feature-specific/company-warehouse/inventory-page-shell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { InventoryItem } from "@/models/data/inventory.model";
import { clearBrokenCounts, getFranchiseInventoryItems } from "@/services/inventory-service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PackageX } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items?: InventoryItem[];
  franchiseId?: number;
}

async function fetchBrokenFranchiseItems(franchiseId: number) {
  const items: InventoryItem[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const response = await getFranchiseInventoryItems(franchiseId, {
      page,
      limit: 50,
      stock: "broken",
    });
    items.push(...(response.data.items ?? []));
    totalPages = response.data.pagination.total_pages;
    page += 1;
  } while (page <= totalPages);
  return items;
}

export default function ClearBrokenCountDialog({
  open,
  onOpenChange,
  items = [],
  franchiseId,
}: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const { data: fetchedItems, isLoading } = useQuery({
    queryKey: ["franchise-inventory", "broken", franchiseId],
    queryFn: () => fetchBrokenFranchiseItems(franchiseId!),
    enabled: open && !!franchiseId,
  });
  const sourceItems = franchiseId ? fetchedItems ?? [] : items;

  const brokenItems = useMemo(
    () => sourceItems.filter((item) => (item.broken_count ?? 0) > 0),
    [sourceItems]
  );

  useEffect(() => {
    if (open) {
      setSelectedIds(new Set());
    }
  }, [open]);

  const allSelected =
    brokenItems.length > 0 && selectedIds.size === brokenItems.length;

  const toggleRow = (id: number, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  };

  const selectAll = () => {
    setSelectedIds(new Set(brokenItems.map((item) => item.ID)));
  };

  const unselectAll = () => {
    setSelectedIds(new Set());
  };

  const { mutate: clearMutation, isPending } = useMutation({
    mutationFn: clearBrokenCounts,
    onSuccess: (response) => {
      toast({
        title: "Broken counts cleared",
        description: `Cleared broken count on ${response.data?.cleared ?? selectedIds.size} item(s).`,
      });
      queryClient.invalidateQueries({ queryKey: ["franchise-inventory"] });
      queryClient.invalidateQueries({ queryKey: ["company-inventory"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-total-cost"] });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to clear broken counts",
        description: error.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  const handleClear = () => {
    if (selectedIds.size === 0) return;
    clearMutation(Array.from(selectedIds));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("w-[95vw] max-w-3xl", glassDialogContent)}>
        <DialogHeader
          className={cn(
            glassDialogHeaderBase,
            "from-rose-100/80 via-orange-50/60 to-amber-100/60 dark:from-rose-500/15 dark:via-orange-500/10 dark:to-amber-500/10"
          )}
        >
          <div className="flex items-center gap-3">
            <DialogIconTile gradient="from-rose-500 to-orange-500 shadow-rose-500/30">
              <PackageX className="size-5" />
            </DialogIconTile>
            <div className="min-w-0 space-y-0.5">
              <DialogTitle>Clear broken count</DialogTitle>
              <DialogDescription>
                Select inventory items to zero their broken count. Sellable
                quantity is not changed.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="space-y-4 overflow-y-auto p-5">
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="bg-white/70 backdrop-blur-md dark:bg-white/10"
              onClick={selectAll}
              disabled={brokenItems.length === 0 || allSelected}
            >
              Select all
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="bg-white/70 backdrop-blur-md dark:bg-white/10"
              onClick={unselectAll}
              disabled={selectedIds.size === 0}
            >
              Unselect all
            </Button>
          </div>
          {isLoading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Loading broken items…
            </div>
          ) : brokenItems.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No items with broken count greater than zero.
            </div>
          ) : (
            <ScrollArea className={cn(glassSurface, "max-h-[48vh] overflow-hidden")}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">Select</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Color</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Broken count</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {brokenItems.map((item) => {
                    const checked = selectedIds.has(item.ID);
                    return (
                      <TableRow key={item.ID}>
                        <TableCell>
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(value) =>
                              toggleRow(item.ID, !!value)
                            }
                            aria-label={`Select ${item.name}`}
                          />
                        </TableCell>
                        <TableCell>{item.product?.name ?? "—"}</TableCell>
                        <TableCell>
                          {item.product_variant?.color ?? "—"}
                        </TableCell>
                        <TableCell>
                          {item.product_variant?.size ?? "—"}
                        </TableCell>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {item.quantity}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums text-orange-500">
                          {item.broken_count}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </div>
        <DialogFooter className={glassDialogFooter}>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            className="bg-gradient-to-r from-rose-600 to-orange-500 text-white shadow-md shadow-rose-500/25 hover:from-rose-500 hover:to-orange-400"
            disabled={selectedIds.size === 0 || isPending}
            onClick={handleClear}
          >
            {isPending ? "Clearing…" : "Clear broken count"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

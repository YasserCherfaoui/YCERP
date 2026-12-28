import {
    DialogIconTile,
    glassDialogContent,
    glassDialogFooter,
    glassDialogHeaderBase,
    glassSurface,
} from "@/components/feature-specific/company-warehouse/inventory-page-shell";
import { Button } from "@/components/ui/button";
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
import { cn } from "@/lib/utils";
import { InventoryDiscrepancy } from "@/models/data/inventory.model";
import {
    alignInventoryDiscrepancies,
    getInventoryDiscrepancies,
} from "@/services/inventory-service";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle } from "lucide-react";
import { useCallback, useState } from "react";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    inventoryId: number | null;
}

export default function InventoryDiscrepanciesDialog({
    open,
    onOpenChange,
    inventoryId,
}: Props) {
    const queryClient = useQueryClient();
    const [fixing, setFixing] = useState(false);

    const { data, isLoading, error } = useQuery({
        queryKey: ["inventory-discrepancies", inventoryId],
        queryFn: () =>
            getInventoryDiscrepancies(inventoryId!, 10, 0).then((r) => r.data),
        enabled: open && inventoryId != null,
    });

    const handleFixDiscrepancies = useCallback(async () => {
        if (!inventoryId || !data?.discrepancies?.length) return;
        setFixing(true);
        try {
            await alignInventoryDiscrepancies(inventoryId);
            await queryClient.invalidateQueries({ queryKey: ["inventory"] });
            await queryClient.invalidateQueries({
                queryKey: ["company-inventory"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["franchise-inventory"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["inventory-total-cost"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["inventory-discrepancies"],
            });
            onOpenChange(false);
        } finally {
            setFixing(false);
        }
    }, [data?.discrepancies?.length, inventoryId, queryClient, onOpenChange]);

    const discrepancies = data?.discrepancies ?? [];
    const canFix = discrepancies.length > 0 && !fixing && inventoryId != null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className={cn("w-[95vw] max-w-3xl", glassDialogContent)}>
                <DialogHeader
                    className={cn(
                        glassDialogHeaderBase,
                        "from-amber-100/80 via-orange-50/60 to-rose-100/60 dark:from-amber-500/15 dark:via-orange-500/10 dark:to-rose-500/10"
                    )}
                >
                    <div className="flex items-center gap-3">
                        <DialogIconTile gradient="from-amber-500 to-orange-500 shadow-amber-500/30">
                            <AlertCircle className="size-5" />
                        </DialogIconTile>
                        <div className="min-w-0 space-y-0.5">
                            <DialogTitle>Inventory discrepancies</DialogTitle>
                            <DialogDescription>
                                Items where current stock (projection) does not match the
                                ledger balance. Fixing aligns the ledger without changing
                                shelf quantities.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>
                <div className="overflow-y-auto p-5">
                    {isLoading ? (
                        <div className="py-8 text-center text-sm text-muted-foreground">
                            Loading…
                        </div>
                    ) : error ? (
                        <div className="rounded-xl border border-destructive/30 bg-destructive/5 py-8 text-center text-sm text-destructive">
                            {error instanceof Error
                                ? error.message
                                : "Failed to load discrepancies"}
                        </div>
                    ) : discrepancies.length === 0 ? (
                        <div className="py-8 text-center text-sm text-muted-foreground">
                            No discrepancies found.
                        </div>
                    ) : (
                        <ScrollArea className={cn(glassSurface, "max-h-[50vh] overflow-hidden")}>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Item</TableHead>
                                        <TableHead className="text-right">
                                            Current
                                        </TableHead>
                                        <TableHead className="text-right">
                                            Ledger
                                        </TableHead>
                                        <TableHead className="text-right">
                                            Delta
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {discrepancies.map(
                                        (row: InventoryDiscrepancy) => (
                                            <TableRow
                                                key={row.inventory_item_id}
                                            >
                                                <TableCell className="font-medium">
                                                    {row.item_name || row.product_name}
                                                </TableCell>
                                                <TableCell className="text-right tabular-nums">
                                                    {row.current_quantity}
                                                </TableCell>
                                                <TableCell className="text-right tabular-nums">
                                                    {row.ledger_balance}
                                                </TableCell>
                                                <TableCell
                                                    className={`text-right font-medium tabular-nums ${
                                                        row.discrepancy !== 0
                                                            ? "text-amber-600 dark:text-amber-400"
                                                            : ""
                                                    }`}
                                                >
                                                    {row.discrepancy > 0
                                                        ? "+"
                                                        : ""}
                                                    {row.discrepancy}
                                                </TableCell>
                                            </TableRow>
                                        )
                                    )}
                                </TableBody>
                            </Table>
                        </ScrollArea>
                    )}
                </div>
                <DialogFooter className={glassDialogFooter}>
                    <Button
                        variant="ghost"
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>
                    <Button
                        className="bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25 hover:from-amber-400 hover:to-orange-400"
                        disabled={!canFix}
                        onClick={handleFixDiscrepancies}
                    >
                        {fixing ? "Aligning…" : "Align ledger to stock"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

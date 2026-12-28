import {
  DialogIconTile,
  glassDialogContent,
  glassDialogHeaderBase,
  glassSurface,
} from "@/components/feature-specific/company-warehouse/inventory-page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { VariantLocationStock } from "@/models/data/inventory.model";
import { MapPin } from "lucide-react";

interface Props {
  productName?: string;
  color?: string;
  size?: string;
  totalQuantity: number;
  locations: VariantLocationStock[];
}

function locationTypeLabel(locationType: string) {
  if (locationType === "company") return "Company";
  if (locationType === "franchise") return "Franchise";
  return locationType || "Location";
}

export default function VariantLocationsDialog({
  productName,
  color,
  size,
  totalQuantity,
  locations,
}: Props) {
  const variantLabel = [color, size].filter(Boolean).join(" · ");

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 min-w-8 rounded-md border-white/60 bg-white/70 px-2 font-medium tabular-nums backdrop-blur-md hover:bg-white/90 dark:border-white/15 dark:bg-white/10 dark:hover:bg-white/15"
          aria-label={`Available quantity across locations: ${totalQuantity}`}
        >
          {totalQuantity}
        </Button>
      </DialogTrigger>
      <DialogContent className={cn("w-[95vw] max-w-md", glassDialogContent)}>
        <DialogHeader
          className={cn(
            glassDialogHeaderBase,
            "from-emerald-100/80 via-sky-50/60 to-indigo-100/60 dark:from-emerald-500/15 dark:via-sky-500/10 dark:to-indigo-500/10"
          )}
        >
          <div className="flex items-center gap-3">
            <DialogIconTile gradient="from-emerald-500 to-sky-500 shadow-emerald-500/30">
              <MapPin className="size-5" />
            </DialogIconTile>
            <div className="min-w-0 space-y-0.5">
              <DialogTitle className="truncate">
                {productName || "Product variant"}
              </DialogTitle>
              <DialogDescription>
                {variantLabel ? `${variantLabel} · ` : ""}
                On-hand quantity at each location
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="overflow-y-auto p-5">
          <div className={cn(glassSurface, "overflow-hidden")}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Location</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {locations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="py-6 text-center text-muted-foreground">
                      No locations have this variant.
                    </TableCell>
                  </TableRow>
                ) : (
                  locations.map((location) => (
                    <TableRow key={location.inventory_id}>
                      <TableCell className="font-medium">
                        {location.name || "Unnamed location"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[11px]",
                            location.location_type === "company"
                              ? "border-indigo-200 bg-indigo-100/80 text-indigo-800 dark:border-indigo-400/30 dark:bg-indigo-500/20 dark:text-indigo-100"
                              : "border-emerald-200 bg-emerald-100/80 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/20 dark:text-emerald-100"
                          )}
                        >
                          {locationTypeLabel(location.location_type)}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-right font-medium tabular-nums",
                          location.quantity === 0 && "text-muted-foreground"
                        )}
                      >
                        {location.quantity}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
              <TableFooter className="bg-white/40 dark:bg-white/[0.04]">
                <TableRow>
                  <TableCell colSpan={2} className="font-semibold">Total</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{totalQuantity}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

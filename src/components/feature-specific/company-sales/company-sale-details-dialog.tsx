import { FidelityDiscountRow } from "@/components/feature-specific/fidelity/fidelity-discount-row";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Sale } from "@/models/data/sale.model";
import { sortByQrCode } from "@/utils/sort-by-qr-code";
import { Ticket } from "lucide-react";

interface Props {
  sale: Sale;
}

export default function ({ sale }: Props) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
          <Ticket />
          Show details
        </DropdownMenuItem>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sale {sale.ID} Details</DialogTitle>
        </DialogHeader>
        <section className="flex flex-col gap-4">
          <ScrollArea className="max-h-[400px]">
            <Table>
              <TableHeader>
                <TableHead>Product</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Total</TableHead>
              </TableHeader>
              <TableBody>
                {sortByQrCode(
                  sale.sale_items,
                  (s) => s.product_variant?.qr_code
                ).map((s) => (
                  <TableRow>
                    <TableCell>{s.product_variant.qr_code}</TableCell>
                    <TableCell>{s.quantity}</TableCell>
                    <TableCell>
                      {new Intl.NumberFormat("en-DZ", {
                        style: "currency",
                        currency: "DZD",
                      }).format((s.product?.price ?? 0) * s.quantity)}
                    </TableCell>
                    <TableCell>
                      {new Intl.NumberFormat("en-DZ", {
                        style: "currency",
                        currency: "DZD",
                      }).format(
                        ((s.product?.price ?? 0) - s.discount) * s.quantity
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>

          <Card className="w-fit min-w-[300px] self-end">
            <div className="flex flex-col gap-2 p-4">
              <div className="flex justify-between">
                <span>Amount</span>
                <span>
                  {new Intl.NumberFormat("en-DZ", {
                    style: "currency",
                    currency: "DZD",
                  }).format(sale.amount)}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="inline-flex items-center gap-1.5">
                  <span>Discount</span>
                  {sale.is_djezzy_student && (
                    <Badge className="bg-emerald-600 text-white text-[10px] px-1.5 py-0">
                      Djezzy Student (-30%)
                    </Badge>
                  )}
                </span>
                <span>
                  {new Intl.NumberFormat("en-DZ", {
                    style: "currency",
                    currency: "DZD",
                  }).format(sale.discount)}
                </span>
              </div>
              <FidelityDiscountRow
                code={sale.fidelity_coupon_code}
                discount={sale.fidelity_discount}
              />
              <div className="flex justify-between">
                <span>Total</span>
                <span>
                  {new Intl.NumberFormat("en-DZ", {
                    style: "currency",
                    currency: "DZD",
                  }).format(sale.total)}
                </span>
              </div>
            </div>
          </Card>
        </section>
      </DialogContent>
    </Dialog>
  );
}

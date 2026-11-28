import TransactionsLogDialog from "@/components/feature-specific/company-warehouse/transactions-log-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MissingVariantRequestResponse } from "@/models/data/missing-variant.model";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { ArrowUpDown, Trash2 } from "lucide-react";

interface CompanyMissingVariantsColumnsProps {
  onCancel?: (request: MissingVariantRequestResponse) => void;
}

export const createCompanyMissingVariantsColumns = ({
  onCancel,
}: CompanyMissingVariantsColumnsProps = {}): ColumnDef<MissingVariantRequestResponse>[] => [
  {
    accessorKey: "product_name",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="px-0 hover:bg-transparent"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Product
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => (
      <div className="font-medium text-foreground">{row.original.product_name}</div>
    ),
  },
  {
    accessorKey: "product_variant_color",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="px-0 hover:bg-transparent"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Color
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => (
      <Badge variant="outline" className="font-normal">
        {row.original.product_variant_color}
      </Badge>
    ),
  },
  {
    accessorKey: "product_variant_size",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="px-0 hover:bg-transparent"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Size
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => (
      <Badge variant="secondary" className="font-mono text-xs">
        {row.original.product_variant_size}
      </Badge>
    ),
  },
  {
    accessorKey: "requested_quantity",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="px-0 hover:bg-transparent"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Quantity
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => (
      <span className="inline-flex min-w-[2rem] items-center justify-center rounded-md bg-sky-500/15 px-2 py-0.5 text-sm font-semibold tabular-nums text-sky-700 dark:text-sky-300">
        {row.original.requested_quantity}
      </span>
    ),
  },
  {
    accessorKey: "franchise_inventory_quantity",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="px-0 hover:bg-transparent"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Franchise stock
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const qty = row.original.franchise_inventory_quantity ?? 0;
      const itemId = row.original.franchise_inventory_item_id;
      if (!itemId) {
        return <span className="tabular-nums text-muted-foreground">{qty}</span>;
      }
      return (
        <TransactionsLogDialog
          inventoryItemId={itemId}
          trigger={
            <button
              type="button"
              className="font-medium tabular-nums text-primary underline-offset-4 hover:underline"
            >
              {qty}
            </button>
          }
        />
      );
    },
  },
  {
    accessorKey: "franchise_name",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="px-0 hover:bg-transparent"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Franchise
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => (
      <span className="font-medium">{row.original.franchise_name}</span>
    ),
  },
  {
    accessorKey: "franchise_administrator_name",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="px-0 hover:bg-transparent"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Requested By
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
  },
  {
    accessorKey: "comment",
    header: "Comment",
    cell: ({ getValue }) => {
      const comment = getValue() as string;
      return comment ? (
        <span className="block max-w-[200px] truncate text-sm" title={comment}>
          {comment}
        </span>
      ) : (
        <span className="text-xs text-muted-foreground">—</span>
      );
    },
  },
  {
    accessorKey: "created_at",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="px-0 hover:bg-transparent"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Created
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ getValue }) => {
      const date = getValue() as string;
      return (
        <span className="whitespace-nowrap text-xs text-muted-foreground">
          {format(new Date(date), "MMM dd, yyyy")}
        </span>
      );
    },
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => {
      const request = row.original;
      const canCancel = request.status === "pending";

      return (
        <div className="flex items-center gap-2">
          {canCancel && onCancel && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              onClick={() => onCancel(request)}
              title="Cancel request"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      );
    },
  },
];

export const companyMissingVariantsColumns = createCompanyMissingVariantsColumns();

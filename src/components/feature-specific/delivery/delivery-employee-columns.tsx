import { Button } from "@/components/ui/button";
import { DeliveryEmployee } from "@/models/data/delivery.model";
import { ColumnDef } from "@tanstack/react-table";
import { Pencil } from "lucide-react";

export function deliveryEmployeeColumns(opts?: {
  onViewProfile?: (employee: DeliveryEmployee) => void;
  onEdit?: (employee: DeliveryEmployee) => void;
}): ColumnDef<DeliveryEmployee>[] {
  const columns: ColumnDef<DeliveryEmployee>[] = [
    {
      header: "ID",
      accessorKey: "ID",
    },
    {
      header: "Name",
      accessorKey: "name",
      cell: ({ row }) => {
        const name = row.original.name;
        if (!opts?.onViewProfile) return name;
        return (
          <Button
            variant="link"
            className="h-auto p-0"
            onClick={() => opts.onViewProfile?.(row.original)}
          >
            {name}
          </Button>
        );
      },
    },
    {
      header: "Email",
      accessorKey: "email",
    },
    {
      header: "Created",
      accessorKey: "CreatedAt",
      cell: ({ row }) => new Date(row.original.CreatedAt).toLocaleDateString(),
    },
  ];

  if (opts?.onEdit) {
    columns.push({
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => opts.onEdit?.(row.original)}
        >
          <Pencil className="mr-1 h-3.5 w-3.5" />
          Edit
        </Button>
      ),
    });
  }

  return columns;
}

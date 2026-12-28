import {
  DialogIconTile,
  glassDialogContent,
  glassDialogFooter,
  glassDialogHeaderBase,
  glassInput,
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
    DialogTrigger,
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
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { InventoryItem } from "@/models/data/inventory.model";
import {
    updateInventoryItem,
    UpdateInventoryItemSchema,
} from "@/schemas/inventory-schema";
import { updateCompanyInventoryItem } from "@/services/inventory-service";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Edit2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";

interface Props {
  inventoryItem: InventoryItem;
  /** When set with onOpenChange, dialog is controlled (e.g. quick-fix from another dialog). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactNode;
}

export default function UpdateInventoryItemDialog({
  inventoryItem,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  trigger,
}: Props) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled =
    controlledOpen !== undefined && controlledOnOpenChange !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? controlledOnOpenChange : setInternalOpen;

  const form = useForm<UpdateInventoryItemSchema>({
    resolver: zodResolver(updateInventoryItem),
    defaultValues: {
      quantity: inventoryItem.quantity,
      comment: "",
    },
  });

  useEffect(() => {
    form.reset({ quantity: inventoryItem.quantity, comment: "" });
  }, [inventoryItem.ID, inventoryItem.quantity, form]);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { mutate: updateItemMutation } = useMutation({
    mutationFn: (data: UpdateInventoryItemSchema) =>
      updateCompanyInventoryItem(inventoryItem.ID, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["company-inventory"] });
      queryClient.invalidateQueries({ queryKey: ["franchise-inventory"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-total-cost"] });
      queryClient.invalidateQueries({
        queryKey: ["inventory-item-transaction-logs", inventoryItem.ID],
      });
      queryClient.invalidateQueries({ queryKey: ["company-missing-variants"] });
      toast({
        title: "Success",
        description: "Inventory item updated successfully",
      });
      setOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isControlled && (
        <DialogTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Edit inventory item">
            <Edit2 />
          </Button>
        </DialogTrigger>
      )}
      {isControlled && trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : null}
      <DialogContent className={cn("w-[95vw] max-w-md", glassDialogContent)}>
        <DialogHeader
          className={cn(
            glassDialogHeaderBase,
            "from-indigo-100/80 via-violet-50/60 to-sky-100/60 dark:from-indigo-500/15 dark:via-violet-500/10 dark:to-sky-500/10"
          )}
        >
          <div className="flex items-center gap-3">
            <DialogIconTile gradient="from-indigo-500 to-violet-500 shadow-indigo-500/30">
              <Edit2 className="size-5" />
            </DialogIconTile>
            <div className="min-w-0 space-y-0.5">
              <DialogTitle>Edit Inventory Item</DialogTitle>
              <DialogDescription className="truncate">
                {inventoryItem.name}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="space-y-4 overflow-y-auto p-5">
          <Form {...form}>
            <div className={cn(glassSurface, "space-y-4 p-4")}>
              <FormField
                control={form.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantity</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        className={glassInput}
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="comment"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reason</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Reason for updating quantity (optional)"
                        className={glassInput}
                        {...field}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </Form>
        </div>
        <DialogFooter className={glassDialogFooter}>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25 hover:from-indigo-500 hover:to-violet-500"
            onClick={form.handleSubmit(
              (data) => updateItemMutation(data),
              console.error
            )}
          >
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

import { RootState } from "@/app/store";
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useSelector } from "react-redux";
import { Link } from "react-router";

interface Props {
    disabled: boolean;
}
export default function ({disabled} : Props) {
  const [open, setOpen] = useState(false);

  const company = useSelector((state: RootState) => state.company.company);
  const form = useForm();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={disabled}>
          <Plus />
          <span className="sm:hidden">Add item</span>
          <span className="hidden sm:inline">Add Inventory Item</span>
        </Button>
      </DialogTrigger>
      <DialogContent className={cn("w-[95vw] max-w-md", glassDialogContent)}>
        <DialogHeader
          className={cn(
            glassDialogHeaderBase,
            "from-indigo-100/80 via-sky-50/60 to-violet-100/60 dark:from-indigo-500/15 dark:via-sky-500/10 dark:to-violet-500/10"
          )}
        >
          <div className="flex items-center gap-3">
            <DialogIconTile gradient="from-indigo-500 to-sky-500 shadow-indigo-500/30">
              <Plus className="size-5" />
            </DialogIconTile>
            <div className="min-w-0 space-y-0.5">
              <DialogTitle>Add Inventory Item</DialogTitle>
              <DialogDescription>
                Choose a product and variant to add to this inventory.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="overflow-y-auto p-5">
          <Form {...form}>
            <div className={cn(glassSurface, "space-y-4 p-4")}>
              {company ? (
                <FormField
                  control={form.control}
                  name="product"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className={glassInput}>
                            <SelectValue placeholder="Select a product" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {company.products?.map((product) => (
                            <SelectItem key={product.ID} value={product.ID.toString()}>
                              {product.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        You can manage your products from{" "}
                        <Link to="/examples/forms" className="underline hover:text-foreground">
                          Products Dashboard
                        </Link>
                        .
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}
              {form.getValues("product") && company ? (
                <FormField
                  control={form.control}
                  name="product_variant"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product Variant</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className={glassInput}>
                            <SelectValue placeholder="Select a product variant" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {company.products
                            ?.find(
                              (product) =>
                                product.ID == parseInt(form.getValues("product"))
                            )
                            ?.product_variants.map((v) => (
                              <SelectItem key={v.ID} value={v.ID.toString()}>
                                {v.color} - {v.size}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        You can manage your products from{" "}
                        <Link to="/examples/forms" className="underline hover:text-foreground">
                          Products Dashboard
                        </Link>
                        .
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}
            </div>
          </Form>
        </div>
        <DialogFooter className={glassDialogFooter}>
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          <Button>Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

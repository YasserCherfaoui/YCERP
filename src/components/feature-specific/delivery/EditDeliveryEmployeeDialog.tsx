import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { DeliveryEmployee } from "@/models/data/delivery.model";
import { UpdateEmployeeSchema, updateEmployeeSchema } from "@/schemas/delivery";
import {
  getDeliveryCompanies,
  updateDeliveryEmployee,
} from "@/services/delivery-service";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

interface EditDeliveryEmployeeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: DeliveryEmployee | null;
}

export default function EditDeliveryEmployeeDialog({
  open,
  onOpenChange,
  employee,
}: EditDeliveryEmployeeDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: companiesData } = useQuery({
    queryKey: ["delivery-companies"],
    queryFn: getDeliveryCompanies,
    enabled: open,
  });
  const companies = companiesData?.data || [];

  const form = useForm<UpdateEmployeeSchema>({
    resolver: zodResolver(updateEmployeeSchema),
    defaultValues: {
      delivery_company_id: employee?.delivery_company_id ?? 0,
      name: employee?.name ?? "",
      email: employee?.email ?? "",
      password: "",
    },
  });

  useEffect(() => {
    if (open && employee) {
      form.reset({
        delivery_company_id: employee.delivery_company_id,
        name: employee.name,
        email: employee.email,
        password: "",
      });
    }
  }, [open, employee, form]);

  const mutation = useMutation({
    mutationFn: (data: UpdateEmployeeSchema) => {
      if (!employee) throw new Error("No employee selected");
      return updateDeliveryEmployee(employee.ID, data);
    },
    onSuccess: () => {
      toast({
        title: "Employee Updated",
        description: "Delivery employee details updated successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["delivery-employees"] });
      queryClient.invalidateQueries({ queryKey: ["delivery-companies"] });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error Updating Employee",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Delivery Employee</DialogTitle>
          <DialogDescription>
            Update the delivery employee details below.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((data) => mutation.mutate(data))}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="delivery_company_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Delivery Company</FormLabel>
                  <Select
                    value={field.value ? String(field.value) : ""}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select delivery company" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {companies.map((company) => (
                        <SelectItem key={company.ID} value={String(company.ID)}>
                          {company.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="Leave blank to keep current password"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Only enter a password if you want to change it.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" type="button">
                  Cancel
                </Button>
              </DialogClose>
              <Button
                type="submit"
                disabled={mutation.isPending || !employee}
              >
                {mutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

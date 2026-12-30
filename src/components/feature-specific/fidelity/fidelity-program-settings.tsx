import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Switch } from "@/components/ui/switch";
import { liquidGlass } from "@/components/feature-specific/crm/crm-theme";
import { cn } from "@/lib/utils";
import { useFidelitySettings } from "@/hooks/use-fidelity";
import { useToast } from "@/hooks/use-toast";
import { FidelitySettingsSchema, fidelitySettingsSchema } from "@/schemas/fidelity";
import { updateFidelitySettings } from "@/services/fidelity-service";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

const NUMBER_FIELDS = [
  {
    name: "earn_percent",
    label: "Points earned (%)",
    description: "Share of the amount actually paid, without delivery. 1 point = 1 DZD.",
    step: "0.01",
  },
  {
    name: "min_withdraw_points",
    label: "Minimum withdrawal",
    description: "Smallest coupon a customer can create, in points.",
    step: "1",
  },
  {
    name: "withdraw_step",
    label: "Withdrawal step",
    description: "Coupon amounts must be a multiple of this.",
    step: "1",
  },
] as const;

const SWITCH_FIELDS = [
  {
    name: "is_enabled",
    label: "Enable fidelity points",
    description: "Customers earn points on purchases made while the program is on.",
  },
  {
    name: "shopify_sync_enabled",
    label: "Create coupons in Shopify",
    description:
      "Lets customers use coupons at the online checkout. The Shopify app needs the read_discounts and write_discounts permissions.",
  },
] as const;

export default function FidelityProgramSettings({
  companyId,
  appearance = "legacy",
}: {
  companyId: number;
  appearance?: "legacy" | "desk";
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useFidelitySettings(companyId);
  const settings = data?.data;

  const form = useForm<FidelitySettingsSchema>({
    resolver: zodResolver(fidelitySettingsSchema),
    defaultValues: {
      is_enabled: false,
      earn_percent: 0,
      min_withdraw_points: 100,
      withdraw_step: 100,
      shopify_sync_enabled: false,
    },
  });

  useEffect(() => {
    if (!settings) return;
    form.reset({
      is_enabled: settings.is_enabled,
      earn_percent: settings.earn_percent,
      min_withdraw_points: settings.min_withdraw_points,
      withdraw_step: settings.withdraw_step,
      shopify_sync_enabled: settings.shopify_sync_enabled,
    });
  }, [settings, form]);

  const { mutate, isPending } = useMutation({
    mutationFn: (values: FidelitySettingsSchema) => updateFidelitySettings(companyId, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fidelity-settings", companyId] });
      toast({ title: "Settings saved", description: "Fidelity program updated." });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Card className={cn(appearance === "desk" && liquidGlass)}>
      <CardHeader>
        <CardTitle className="text-base">Points program</CardTitle>
        <CardDescription>
          Customers earn points on what they pay and turn them into single-use coupons.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit((values) => mutate(values))}>
          <CardContent className="space-y-5">
            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error.message}
              </p>
            )}
            {SWITCH_FIELDS.map(({ name, label, description }) => (
              <FormField
                key={name}
                control={form.control}
                name={name}
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between gap-4 space-y-0">
                    <div className="space-y-0.5">
                      <FormLabel>{label}</FormLabel>
                      <FormDescription>{description}</FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
            ))}
            <div className="grid gap-4 sm:grid-cols-3">
              {NUMBER_FIELDS.map(({ name, label, description, step }) => (
                <FormField
                  key={name}
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{label}</FormLabel>
                      <FormControl>
                        <Input type="number" min={0} step={step} {...field} />
                      </FormControl>
                      <FormDescription>{description}</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
            </div>
          </CardContent>
          <CardFooter>
            {/* Saving before the current values load would overwrite them. */}
            <Button type="submit" disabled={isPending || isLoading || !settings}>
              {isPending ? "Saving..." : "Save"}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}

import { z } from "zod";

export const fidelitySettingsSchema = z
  .object({
    is_enabled: z.boolean(),
    earn_percent: z.coerce
      .number({ invalid_type_error: "Enter a percentage" })
      .min(0, "Must be between 0 and 100")
      .max(100, "Must be between 0 and 100"),
    min_withdraw_points: z.coerce
      .number({ invalid_type_error: "Enter a number of points" })
      .int("Must be a whole number")
      .min(1, "Must be at least 1"),
    withdraw_step: z.coerce
      .number({ invalid_type_error: "Enter a number of points" })
      .int("Must be a whole number")
      .min(1, "Must be at least 1"),
    shopify_sync_enabled: z.boolean(),
  })
  .refine((v) => !v.is_enabled || v.earn_percent > 0, {
    message: "Set a percentage above 0 to enable the program",
    path: ["earn_percent"],
  });

export type FidelitySettingsSchema = z.infer<typeof fidelitySettingsSchema>;

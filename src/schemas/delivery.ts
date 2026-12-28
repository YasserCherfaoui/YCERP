

import { z } from "zod";

export const createDeliveryCompanySchema = z.object({
  name: z.string().min(1, { message: "Name is required" }),
  company_id: z.number().int().positive({ message: "Company ID must be a positive number" }),
});

export type CreateDeliveryCompanySchema = z.infer<typeof createDeliveryCompanySchema>;

export const createEmployeeSchema = z.object({
  delivery_company_id: z.number().int().positive({ message: "Delivery company ID must be a positive number" }),
  name: z.string().min(1, { message: "Name is required" }),
  email: z.string().email({ message: "Invalid email format" }),
  password: z.string().min(1, { message: "Password is required" }),
});

export type CreateEmployeeSchema = z.infer<typeof createEmployeeSchema>;

export const updateEmployeeSchema = z.object({
  delivery_company_id: z.number().int().positive({ message: "Delivery company is required" }),
  name: z.string().min(1, { message: "Name is required" }),
  email: z.string().email({ message: "Invalid email format" }),
  password: z.string().optional(),
});

export type UpdateEmployeeSchema = z.infer<typeof updateEmployeeSchema>;


export const loginEmployeeSchema = z.object({
  email: z.string().email({ message: "Invalid email format" }),
  password: z.string().min(1, { message: "Password is required" }),
});

export type LoginEmployeeSchema = z.infer<typeof loginEmployeeSchema>;

export const createDeliveryPaymentSchema = z.object({
  delivery_employee_id: z.coerce.number().int().positive({ message: "Select a delivery employee" }),
  amount: z.coerce.number().int().positive({ message: "Amount must be a positive number" }),
  notes: z.string().optional(),
});

export type CreateDeliveryPaymentSchema = z.infer<typeof createDeliveryPaymentSchema>;

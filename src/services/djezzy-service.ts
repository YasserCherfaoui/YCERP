import { baseUrl } from "@/app/constants";
import { APIResponse } from "@/models/responses/api-response.model";

export interface DjezzyEligibilityResult {
  configured: boolean;
  valid_djezzy_number: boolean;
  msisdn: string;
  eligible: boolean;
  source?: "customer_profile" | "djezzy_api" | string;
}

export const checkDjezzyStudentProfile = async (
  phone: string
): Promise<APIResponse<DjezzyEligibilityResult>> => {
  const params = new URLSearchParams({ phone: phone.trim() });
  const response = await fetch(
    `${baseUrl}/djezzy/check-profile?${params.toString()}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    }
  );

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      (payload as { message?: string })?.message ||
        "Failed to check Djezzy Student eligibility"
    );
  }
  return payload as APIResponse<DjezzyEligibilityResult>;
};

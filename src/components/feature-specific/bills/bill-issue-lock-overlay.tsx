import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getBillIssueLockStatus } from "@/services/bill-service";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, MessageCircle, ShieldAlert } from "lucide-react";
import { useState } from "react";
import PendingBillIssuesDialog from "./pending-bill-issues-dialog";

function hasAuthToken() {
  return Boolean(localStorage.getItem("token"));
}

export default function BillIssueLockOverlay() {
  const [reviewOpen, setReviewOpen] = useState(false);

  const { data } = useQuery({
    queryKey: ["bill-issue-lock-status"],
    queryFn: getBillIssueLockStatus,
    enabled: hasAuthToken(),
    refetchInterval: (query) =>
      query.state.data?.data?.locked ? 5000 : 15000,
    retry: false,
  });

  const status = data?.data;
  if (!status) return null;

  // Concerned franchise is locked until admin approves or rejects the pending bill issue.
  if (status.locked) {
    const phone = status.contact_phone || "0770796679";
    const whatsappUrl = status.whatsapp_url || "https://wa.me/213770796679";
    return (
      <Dialog open modal>
        <DialogContent
          className="sm:max-w-md [&>button]:hidden"
          onEscapeKeyDown={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="h-5 w-5" />
              Account Paused — Approval Required
            </DialogTitle>
            <DialogDescription className="pt-2 space-y-2 text-sm text-foreground">
              <p>
                A bill issue has been submitted for your franchise. All
                operations are paused until the administration reviews and
                approves it.
              </p>
              <p className="font-medium">
                Please contact the administration on WhatsApp at{" "}
                <span className="font-bold">{phone}</span>.
              </p>
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end pt-2">
            <Button asChild className="bg-emerald-600 hover:bg-emerald-700">
              <a href={whatsappUrl} target="_blank" rel="noreferrer">
                <MessageCircle className="h-4 w-4 mr-2" />
                Call / WhatsApp {phone}
              </a>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Admin banner: shows pending bill issues across locked franchises without blocking admin.
  const pendingFranchises = status.pending_franchises ?? [];
  if (status.pending_count > 0 && pendingFranchises.length > 0) {
    const names = pendingFranchises
      .map((f) => `${f.franchise_name || `#${f.franchise_id}`} (${f.pending_count})`)
      .join(", ");
    return (
      <>
        <div className="fixed top-0 inset-x-0 z-50 bg-amber-500 text-black px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-sm shadow">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {status.pending_count} pending bill issue(s) — paused franchises:{" "}
              {names}
            </span>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setReviewOpen(true)}
          >
            Review Now
          </Button>
        </div>
        <PendingBillIssuesDialog
          open={reviewOpen}
          onOpenChange={setReviewOpen}
        />
      </>
    );
  }

  return null;
}

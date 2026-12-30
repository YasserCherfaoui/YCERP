import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { liquidGlass } from "@/components/feature-specific/crm/crm-theme";
import { cn } from "@/lib/utils";
import { ExitBill } from "@/models/data/bill.model";
import { FRANCHISE_TYPES, Franchise } from "@/models/data/franchise.model";
import {
  deleteFranchise,
  getFranchiseAdministratorToken,
  updateFranchiseRequireOrderAlert,
} from "@/services/franchise-service";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleUserRound, Copy, ExternalLink, Inspect, Key, MapPin, Trash2 } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import FranchiseInsights from "./franchise-insights";
import MakeBillDialog from "./make-bill-dialog";
import PrepareExitBillDialog from "./prepare-exit-bill-dialog";
import PreparingExitBillsPicker from "./preparing-exit-bills-picker";

interface Props {
  franchise: Franchise;
  preparingExitBills?: ExitBill[];
  dateRange?: {
    from: Date | undefined;
    to: Date | undefined;
  };
  appearance?: "legacy" | "desk";
}

export default function ({ franchise, preparingExitBills = [], dateRange, appearance = "legacy" }: Props) {
  const [open, setOpen] = useState(false);
  const [tokenDialogOpen, setTokenDialogOpen] = useState(false);
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);
  const [dashboardDialogOpen, setDashboardDialogOpen] = useState(false);
  const [dashboardLink, setDashboardLink] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [prepareBill, setPrepareBill] = useState<ExitBill | null>(null);
  const [prepareOpen, setPrepareOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  
  // Check if user is admin (not moderator)
  const isModerator = pathname.includes("moderator");
  const isAdmin = !isModerator;

  const handlePreparingBadgeClick = () => {
    if (preparingExitBills.length === 0) return;
    if (preparingExitBills.length === 1) {
      setPrepareBill(preparingExitBills[0]);
      setPrepareOpen(true);
      return;
    }
    setPickerOpen(true);
  };

  const handlePickBill = (bill: ExitBill) => {
    setPickerOpen(false);
    setPrepareBill(bill);
    setPrepareOpen(true);
  };
  const { mutate: deleteFranchiseMutation, isPending } = useMutation({
    mutationFn: deleteFranchise,
    onSuccess: () => {
      toast({
        title: "Franchise Deleted",
        description: "Franchise was deleted successfully",
      });
      queryClient.invalidateQueries({
        queryKey: ["franchises"],
      });
      setOpen(false);
    },
    onError: () => {
      toast({
        title: "Error deleting franchise",
        description: "Something went wrong",
        variant: "destructive",
      });
      setOpen(false);
    },
  });

  const {
    mutate: toggleOrderAlertMutation,
    isPending: isOrderAlertPending,
  } = useMutation({
    mutationFn: (enabled: boolean) =>
      updateFranchiseRequireOrderAlert(franchise.ID, enabled),
    onSuccess: (_data, enabled) => {
      toast({
        title: enabled ? "Order alert enabled" : "Order alert disabled",
        description: enabled
          ? `${franchise.name} must respond to pending order popups.`
          : `${franchise.name} will not receive pending order popups.`,
      });
      queryClient.invalidateQueries({ queryKey: ["franchises"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Could not update order alert",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const { mutate: getTokenMutation, isPending: isTokenLoading } = useMutation({
    mutationFn: getFranchiseAdministratorToken,
    onSuccess: (data) => {
      setGeneratedToken(data.data.token);
      toast({
        title: "Success",
        description: "Token retrieved successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const { mutate: openDashboardMutation, isPending: isOpenDashboardLoading } = useMutation({
    mutationFn: getFranchiseAdministratorToken,
    onSuccess: (data) => {
      const url = `${window.location.origin}/myFranchise/login?token=${encodeURIComponent(data.data.token)}`;
      setDashboardLink(url);
      setDashboardDialogOpen(true);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCopyDashboardLink = () => {
    if (dashboardLink) {
      navigator.clipboard.writeText(dashboardLink);
      toast({
        title: "Copied",
        description: "Link copied to clipboard",
      });
    }
  };

  const handleDashboardDialogOpenChange = (newOpen: boolean) => {
    setDashboardDialogOpen(newOpen);
    if (!newOpen) setDashboardLink(null);
  };

  const handleCopyToken = () => {
    if (generatedToken) {
      navigator.clipboard.writeText(generatedToken);
      toast({
        title: "Copied",
        description: "Token copied to clipboard",
      });
    }
  };

  const handleGetToken = () => {
    getTokenMutation(franchise.ID);
  };

  const handleTokenDialogOpenChange = (newOpen: boolean) => {
    setTokenDialogOpen(newOpen);
    if (!newOpen) {
      // Reset token when dialog closes
      setGeneratedToken(null);
    }
  };
  return (
    <Card className={cn("p-4 flex flex-col gap-2", appearance === "desk" && liquidGlass)}>
      <CardTitle className="text-lg sm:text-xl flex justify-between items-center gap-2">
        <span className="flex min-w-0 flex-1 items-center gap-2">
          <span className="truncate">{franchise.name}</span>
          {franchise.franchise_type === FRANCHISE_TYPES.VIP && (
            <Badge variant="secondary" className="shrink-0 text-xs font-semibold uppercase tracking-wide bg-yellow-300 text-black" color="primary">
              VIP
            </Badge>
          )}
          {preparingExitBills.length > 0 && (
            <Badge
              role="button"
              tabIndex={0}
              onClick={handlePreparingBadgeClick}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handlePreparingBadgeClick();
                }
              }}
              variant="secondary"
              className="shrink-0 cursor-pointer text-xs font-semibold uppercase tracking-wide bg-yellow-300 text-black hover:bg-yellow-400"
            >
              Preparing{preparingExitBills.length > 1 ? ` (${preparingExitBills.length})` : ""}
            </Badge>
          )}
        </span>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant={"ghost"} className="text-red-500 flex-shrink-0">
              <Trash2 className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Franchise?</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this franchise? This action
                cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                disabled={isPending}
                variant={"destructive"}
                onClick={() => deleteFranchiseMutation(franchise.ID)}
              >
                Delete
              </Button>
              <Button variant={"outline"} onClick={() => setOpen(false)}>
                Cancel
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardTitle>
      <CardContent className="p-0">
        <div className="flex flex-col">
          <span className="flex gap-2 font-bold">
            <CircleUserRound />
            Administrator
          </span>
          {franchise.franchise_administrators[0].full_name}
        </div>
        <div className="flex flex-col">
          <span className="flex gap-2 font-bold">
            <MapPin />
            Address
          </span>
          {franchise.city}, {franchise.state}
        </div>

        {isAdmin && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border p-3">
            <div className="space-y-0.5">
              <Label htmlFor={`require-order-alert-${franchise.ID}`}>
                Require order alert
              </Label>
              <p className="text-xs text-muted-foreground">
                Force this franchise to respond to new ship-from-store order
                popups.
              </p>
            </div>
            <Switch
              id={`require-order-alert-${franchise.ID}`}
              checked={!!franchise.require_order_alert}
              disabled={isOrderAlertPending}
              onCheckedChange={(checked) => toggleOrderAlertMutation(checked)}
            />
          </div>
        )}
        
        {/* Admin-only insights */}
        {isAdmin && dateRange && dateRange.from && dateRange.to && (
          <div className="mt-4 pt-4 border-t">
            <h4 className="text-sm font-semibold mb-2 text-muted-foreground">Insights</h4>
            <FranchiseInsights 
              franchiseId={franchise.ID} 
              dateRange={dateRange}
            />
          </div>
        )}
      </CardContent>
      <CardFooter className="flex flex-wrap justify-end p-0 gap-2">
        {isAdmin && (
          <Dialog open={tokenDialogOpen} onOpenChange={handleTokenDialogOpenChange}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="flex-shrink-0">
                <Key className="h-4 w-4 sm:mr-2" />
                <span>Token</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] max-w-[95vw]">
              <DialogHeader>
                <DialogTitle className="text-base sm:text-lg">Franchise Administrator Token</DialogTitle>
                <DialogDescription className="text-xs sm:text-sm">
                  Get the JWT token for the administrator of{" "}
                  <span className="font-semibold">{franchise.name}</span>
                  {franchise.franchise_administrators?.[0] && (
                    <> ({franchise.franchise_administrators[0].full_name})</>
                  )}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                {!generatedToken ? (
                  <div className="text-xs sm:text-sm text-muted-foreground">
                    Click the button below to retrieve the authentication token for this franchise administrator.
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="text-xs sm:text-sm font-medium">JWT Token</label>
                    <div className="flex gap-2">
                      <Input
                        value={generatedToken}
                        readOnly
                        className="font-mono text-xs flex-1 min-w-0"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={handleCopyToken}
                        className="flex-shrink-0"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Token expires in 30 days. Copy and save this token securely.
                    </p>
                  </div>
                )}
              </div>
              <DialogFooter className="flex-col sm:flex-row gap-2">
                <Button 
                  onClick={() => handleTokenDialogOpenChange(false)} 
                  variant="outline"
                  className="w-full sm:w-auto"
                >
                  {generatedToken ? "Close" : "Cancel"}
                </Button>
                {!generatedToken && (
                  <Button
                    disabled={isTokenLoading}
                    onClick={handleGetToken}
                    className="w-full sm:w-auto"
                  >
                    {isTokenLoading ? "Loading..." : "Get Token"}
                  </Button>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
        <MakeBillDialog franchise={franchise} />
        {isAdmin && (
          <>
            <Button
              variant="outline"
              size="sm"
              className="flex-shrink-0"
              disabled={isOpenDashboardLoading}
              onClick={() => openDashboardMutation(franchise.ID)}
              title="Get link to open franchise dashboard in an incognito window"
            >
              <ExternalLink className="h-4 w-4 sm:mr-2" />
              <span>{isOpenDashboardLoading ? "Loading…" : "Dashboard"}</span>
            </Button>
            <Dialog open={dashboardDialogOpen} onOpenChange={handleDashboardDialogOpenChange}>
              <DialogContent className="sm:max-w-[500px] max-w-[95vw]">
                <DialogHeader>
                  <DialogTitle className="text-base sm:text-lg">Open franchise dashboard</DialogTitle>
                  <DialogDescription className="text-xs sm:text-sm">
                    Open the link below in an <strong>incognito or private window</strong> to log in to the{" "}
                    <span className="font-semibold">{franchise.name}</span> dashboard without affecting your current session.
                  </DialogDescription>
                </DialogHeader>
                {dashboardLink && (
                  <div className="space-y-3 py-2">
                    <label className="text-xs sm:text-sm font-medium">Login link</label>
                    <div className="flex gap-2">
                      <Input
                        value={dashboardLink}
                        readOnly
                        className="font-mono text-xs flex-1 min-w-0"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={handleCopyDashboardLink}
                        className="flex-shrink-0"
                        title="Copy link"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Copy the link and paste it into a new incognito/private window. The token in the link expires in 30 days.
                    </p>
                  </div>
                )}
                <DialogFooter>
                  <Button variant="outline" onClick={() => handleDashboardDialogOpenChange(false)}>
                    Close
                  </Button>
                  {dashboardLink && (
                    <Button onClick={handleCopyDashboardLink}>
                      <Copy className="h-4 w-4 sm:mr-2" />
                      Copy link
                    </Button>
                  )}
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </>
        )}
        <Button 
          onClick={()=> navigate(franchise.ID.toString())}
          size="sm"
          className="flex-shrink-0"
        >
          <Inspect className="h-4 w-4 sm:mr-2" />
          <span>Consult</span>
        </Button>
      </CardFooter>
      <PreparingExitBillsPicker
        bills={preparingExitBills}
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={handlePickBill}
      />
      <PrepareExitBillDialog
        bill={prepareBill}
        open={prepareOpen}
        onOpenChange={(next) => {
          setPrepareOpen(next);
          if (!next) setPrepareBill(null);
        }}
      />
    </Card>
  );
}

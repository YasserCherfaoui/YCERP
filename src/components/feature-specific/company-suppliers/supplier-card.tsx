import { liquidGlass, tile } from "@/components/feature-specific/crm/crm-theme";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Supplier } from "@/models/data/supplier.model";
import { Navigation } from "lucide-react";
import { useNavigate } from "react-router-dom";
import SupplierEntryBillDialog from "./supplier-entry-bill-dialog";
import SupplierRemoveDialog from "./supplier-remove-dialog";

interface Props {
  supplier: Supplier;
  appearance?: "legacy" | "desk";
}

const DESK_AVATAR_TONES = [tile.indigo.icon, tile.sky.icon, tile.emerald.icon, tile.amber.icon, tile.violet.icon, tile.rose.icon];

export default function ({ supplier, appearance = "legacy" }: Props) {
  const navigate = useNavigate();
  const isDesk = appearance === "desk";
  const avatarTone = DESK_AVATAR_TONES[supplier.name.charCodeAt(0) % DESK_AVATAR_TONES.length];
  return (
    <Card className={cn("flex w-full flex-col", isDesk && cn("overflow-hidden", liquidGlass))}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">
          <div className="flex gap-2 items-center">
            <Avatar>
              <AvatarFallback className={isDesk ? avatarTone : undefined}>
                {supplier.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            {supplier.name}
          </div>
          <SupplierRemoveDialog supplier={supplier} />
        </CardTitle>
        <CardDescription>{supplier.address}</CardDescription>
      </CardHeader>

      <CardFooter className="flex flex-wrap gap-2">
        <SupplierEntryBillDialog supplierID={supplier.ID} />
        <Button className="flex-1 sm:flex-none" onClick={()=> navigate(supplier.ID.toString())} >
          <Navigation />
          View
        </Button>
      </CardFooter>
    </Card>
  );
}

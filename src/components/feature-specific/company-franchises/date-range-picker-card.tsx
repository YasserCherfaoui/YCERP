import { liquidGlass } from "@/components/feature-specific/crm/crm-theme";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DatePickerWithRange } from "@/components/ui/date-range-picker";
import { cn } from "@/lib/utils";
import { Calendar } from "lucide-react";
import { DateRange } from "react-day-picker";

interface DateRangePickerCardProps {
  dateRange: DateRange | undefined;
  onDateRangeChange: (dateRange: DateRange | undefined) => void;
  appearance?: "legacy" | "desk";
}

export default function DateRangePickerCard({ dateRange, onDateRangeChange, appearance = "legacy" }: DateRangePickerCardProps) {
  return (
    <Card className={cn("mb-6", appearance === "desk" && liquidGlass)}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Select Date Range
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-4">
          <DatePickerWithRange
            date={dateRange}
            onSelect={onDateRangeChange}
            className="w-full md:max-w-sm"
          />
          <div className="text-sm text-muted-foreground">
            <p>• Select a single date or date range</p>
            <p>• Insights will be calculated for the selected period</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

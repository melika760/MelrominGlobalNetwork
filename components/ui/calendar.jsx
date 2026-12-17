"use client";

import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import { DayPicker } from "react-day-picker";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

function Calendar({ className, classNames, showOutsideDays = true, ...props }) {
  const navigationButton = cn(
    buttonVariants({ variant: "outline" }),
    "absolute top-1 h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100"
  );
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      navLayout="around"
      className={cn("p-3", className)}
      classNames={{
        months: "flex flex-col gap-4 sm:flex-row",
        month: "relative space-y-4",
        month_caption: "flex items-center justify-center pt-1",
        caption_label: "text-sm font-medium",
        button_previous: cn(navigationButton, "left-1"),
        button_next: cn(navigationButton, "right-1"),
        month_grid: "w-full border-collapse space-y-1",
        weekdays: "flex",
        weekday: "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]",
        week: "flex w-full mt-2",
        day: "relative h-9 w-9 p-0 text-center text-sm focus-within:z-20",
        day_button: cn(buttonVariants({ variant: "ghost" }), "h-9 w-9 p-0 font-normal"),
        selected: "[&>button]:bg-primary [&>button]:text-primary-foreground",
        today: "[&>button]:bg-accent [&>button]:text-accent-foreground",
        outside: "text-muted-foreground opacity-50",
        disabled: "text-muted-foreground opacity-50",
        range_end: "[&>button]:rounded-r-md",
        range_start: "[&>button]:rounded-l-md",
        range_middle: "[&>button]:bg-accent [&>button]:text-accent-foreground",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: iconClass }) => {
          const Icon = { left: ChevronLeft, right: ChevronRight, down: ChevronDown, up: ChevronUp }[orientation] ?? ChevronRight;
          return <Icon className={cn("h-4 w-4", iconClass)} aria-hidden="true" />;
        },
      }}
      {...props}
    />
  );
}
Calendar.displayName = "Calendar";

export { Calendar };

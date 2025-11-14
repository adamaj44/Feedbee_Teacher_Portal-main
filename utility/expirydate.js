"use client"

import * as React from "react"
import { CalendarIcon } from "lucide-react"
import { Calendar } from "@/components/ui/calendar"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover"
import { format, isSameDay, isBefore } from "date-fns"

export function CalendarDemo({ expdate, setDate }) {
  const today = new Date()

  const handleDateSelect = (date) => {
    if (date && !isBefore(date, today)) {
      setDate(date)
    }
  }

  return (
    <div className="relative">
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="flex items-center space-x-2 border border-gray-700 bg-gray-900 text-white shadow-md px-4 py-2 rounded-lg hover:bg-gray-800 transition"
          >
            <CalendarIcon className="h-5 w-5 text-gray-400" />
            <span>
              {expdate && !isSameDay(expdate, today)
                ? `Expiry: ${format(expdate, "PPP")}`
                : "Set Expiry Date"}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="p-0 w-auto shadow-lg rounded-lg border border-gray-700 bg-gray-900 text-white">
          <Calendar
            mode="single"
            selected={expdate}
            onSelect={handleDateSelect}
            fromDate={today} // Restricts past dates
            className="rounded-md border border-gray-700 bg-gray-900 text-gray-300"
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}

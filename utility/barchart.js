"use client"

import { Bar, BarChart, CartesianGrid, XAxis } from "recharts"

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"

const month = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

const chartData = [
  { month: month[0], reach: 186 },
  { month: month[2], reach: 305 },
  { month: month[4], reach: 237 },
  { month: month[5], reach: 73 },
]

const chartConfig = {
  reach: {
    label: "Reach",
    color: "#2563eb", // Blue color
  },
}

export function RectangularChart() {
  return (
    <ChartContainer config={chartConfig} className="h-[304px] w-[600px]">
      <BarChart accessibilityLayer data={chartData}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickLine={false}
          tickMargin={10}
          axisLine={false}
          tickFormatter={(value) => value.slice(0, 3)}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="reach" fill={chartConfig.reach.color} radius={4} />
      </BarChart>
    </ChartContainer>
  )
}

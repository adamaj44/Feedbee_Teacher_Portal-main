"use client"

import * as React from "react"
import { TrendingUp } from "lucide-react"
import { Label, Pie, PieChart } from "recharts"
import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import axios from "axios"

const chartConfig = {
  visitors: { label: "Visitors" },
  chrome: { label: "good", color: "#ffffff" },
  safari: { label: "moderate", color: "#9acd32" },
}

export function RoundChart({ teacher_id }) {
  const [Comments, setComments] = useState([])
  const [GOOD, SETGOOD] = useState(0)
  const [MODERATE, SETMODERATE] = useState(0)

  useEffect(() => {
    async function fetchComments() {
      try {
        const response = await axios.get(`${process.env.NEXT_PUBLIC_BACKEND_URL}/getTeacherComments/${teacher_id}`)
        console.log("responses:", response.data.response)
        setComments(response.data.response) // Updates state with the fetched comments
      } catch (error) {
        console.log(error.message)
      }
    }

    fetchComments()
  }, [teacher_id]) // Fetch comments when `teacher_id` changes

  useEffect(() => {
    let good = 0, moderate = 0
    Comments.forEach(comment => {
      if (comment.sentiment === "moderate") moderate++
      else if (comment.sentiment === "good") good++
    })

    SETGOOD(good)
    SETMODERATE(moderate)
  }, [Comments]) // Classify comments whenever Comments state updates

  const chartData = [
    { browser: "good", visitors: GOOD, fill: "var(--color-chrome)" },
    { browser: "moderate", visitors: MODERATE, fill: "#9acd32" }
  ]

  const totalVisitors = Comments.length // Total visitors = number of comments

  return (
    <Card className="flex flex-col dark">
      <CardHeader className="items-center pb-0">
        <CardTitle>Comments Till Date</CardTitle>
        <CardDescription>{new Date().toLocaleDateString()}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 pb-0">
        <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-[250px]">
          <PieChart>
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
            <Pie data={chartData} dataKey="visitors" nameKey="browser" innerRadius={60} strokeWidth={5}>
              <Label
                content={({ viewBox }) =>
                  viewBox?.cx && viewBox?.cy ? (
                    <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                      <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-3xl font-bold">
                        {totalVisitors.toLocaleString()}
                      </tspan>
                      <tspan x={viewBox.cx} y={viewBox.cy + 24} className="fill-muted-foreground">
                        Visitors
                      </tspan>
                    </text>
                  ) : null
                }
              />
            </Pie>
          </PieChart>
        </ChartContainer>
      </CardContent>
      <CardFooter className="flex-col gap-2 text-sm">
        <div className="flex items-center gap-2 font-medium leading-none">
          Trending up by 5.2% this month <TrendingUp className="h-4 w-4" />
        </div>
        <div className="leading-none text-muted-foreground">Showing total appreciating visitors</div>
      </CardFooter>
    </Card>
  )
}

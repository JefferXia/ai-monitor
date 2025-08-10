import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { sendToBackground, sendToContentScript } from "@plasmohq/messaging"

export function CrawlContainer({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const [csData, setCsData] = useState()

  const analysisComments = async () => {
    const csResponse = await sendToContentScript({
      name: "query-comments",
      body: "xxx"
    })
    setCsData(csResponse)
  }

  const findDaren = async () => {
    const csResponse = await sendToContentScript({
      name: "query-daren",
      body: "xxx"
    })
    setCsData(csResponse)
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Button type="submit" className="w-full" onClick={analysisComments}>
        分析评论数据
      </Button>
      <br />
      <label>Text Data:</label>
      <p>{csData}</p>
    </div>
  )
}


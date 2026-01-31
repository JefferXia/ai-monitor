import type { PlasmoMessaging } from "@plasmohq/messaging"

const SERVER_URL = process.env.PLASMO_PUBLIC_API_URL;

export type CheckPointRequest = {
  userId: string
}

export type CheckPointResponse = {
  success: boolean
  data?: any
  error?: string
}

const handler: PlasmoMessaging.MessageHandler<CheckPointRequest, CheckPointResponse> = async (req, res) => {
  try {
    const { userId } = req.body || {}
    if (!userId) {
      res.send({ success: false, error: "缺少必要参数" })
      return
    }

    const response = await fetch(`${SERVER_URL}/api/my/balance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId })
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      res.send({ success: false, error: data?.error || data?.message || "查询失败" })
      return
    }

    res.send({ success: true, data: data.data })
  } catch (e: any) {
    res.send({ success: false, error: e?.message || String(e) })
  }
}

export default handler 
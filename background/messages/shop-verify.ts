import type { PlasmoMessaging } from "@plasmohq/messaging"

const SERVER_URL = process.env.PLASMO_PUBLIC_API_URL;

export type ShopVerifyRequest = {
  phone: string
  shopName: string
  shopUrl: string
}

export type ShopVerifyResponse = {
  success: boolean
  data?: any
  error?: string
}

const handler: PlasmoMessaging.MessageHandler<ShopVerifyRequest, ShopVerifyResponse> = async (req, res) => {
  try {
    const { phone, shopName, shopUrl } = req.body || {}
    if (!phone || !shopName || !shopUrl) {
      res.send({ success: false, error: "缺少必要参数" })
      return
    }

    const response = await fetch(`${SERVER_URL}/api/shop-verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, shopName, shopUrl })
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      res.send({ success: false, error: data?.error || data?.message || "登录失败" })
      return
    }

    if(data.status === 'fail') {
      res.send({ success: false, error: data?.message || "登录失败" })
    }
    res.send({ success: true, data: data.userInfo })
  } catch (e: any) {
    res.send({ success: false, error: e?.message || String(e) })
  }
}

export default handler 
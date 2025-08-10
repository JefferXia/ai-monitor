import type { PlasmoMessaging } from "@plasmohq/messaging"

const handler: PlasmoMessaging.MessageHandler = async (req, res) => {
  const dataUrl = await chrome.tabs.captureVisibleTab(null, { format: "png" })
  res.send(dataUrl)
}

export default handler

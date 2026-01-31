import { aweme as api } from "@/lib/dy"
import type { PlasmoCSConfig } from "plasmo"

import { useMessage } from "@plasmohq/messaging/hook"

export const config: PlasmoCSConfig = {
  all_frames: true,
  matches: ["https://www.douyin.com/*"]
}

const parseComments = (containerSelector = ".comments--vF6z0") => {
  const container = document.querySelector(containerSelector)
  if (!container) return []

  return Array.from(container.querySelectorAll(".comment--pt6M8")).map(
    (commentDiv) => {
      const name =
        commentDiv
          .querySelector(".name--qh9rl")
          ?.textContent?.replace(/：$/, "") || ""
      const msg = commentDiv.querySelector(".msg--pBG0_")?.textContent || ""
      return { name, msg }
    }
  )
}

const parseDouyinUrl = () => {
  try {
    const url = window.location.href
    const urlObj = new URL(url)

    // 首先尝试从URL参数中获取modal_id (原有格式)
    const modalId = urlObj.searchParams.get("modal_id")
    if (modalId) {
      console.log("modalId from params:", modalId)
      return modalId
    }

    // 尝试从路径中提取视频ID (新格式: /video/7444854741378616611)
    const pathname = urlObj.pathname
    const videoIdMatch = pathname.match(/\/video\/(\d+)/)
    if (videoIdMatch && videoIdMatch[1]) {
      const videoId = videoIdMatch[1]
      console.log("videoId from path:", videoId)
      return videoId
    }

    console.log("No video ID found in URL:", url)
    return null
  } catch (error) {
    console.error("Invalid URL:", error)
    return null
  }
}

const getPageInfo = () => {
  try {
    // 获取favicon
    let faviconUrl = null
    const favicon = document.querySelector(
      'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]'
    )
    if (favicon) {
      faviconUrl = favicon.getAttribute("href")
      // 如果是相对路径，转换为绝对路径
      if (faviconUrl && !faviconUrl.startsWith("http")) {
        faviconUrl = new URL(faviconUrl, window.location.origin).href
      }
    }

    return {
      favicon: faviconUrl,
      title: document.title,
      url: window.location.href
    }
  } catch (error) {
    console.error("获取页面信息失败:", error)
  }
}

const queryDyVideoDetail = async (awemeId: string) => {
  try {
    const awemeDetail = await api
      .awemeDetail(awemeId)
      .then((res) => res.aweme_detail)
    if (awemeDetail.media_type === 2) {
      return {
        success: false,
        message: "未检测到视频语音"
      }
    } else if (awemeDetail.media_type === 4) {
      const audioDuration = awemeDetail.music?.audition_duration
      const audioUrl = awemeDetail.music?.play_url?.url_list?.[0]
      const title = awemeDetail.caption || awemeDetail.desc
      if (audioUrl) {
        return {
          success: true,
          audioUrl: audioUrl,
          audioDuration: audioDuration,
          id: awemeId,
          title: title,
          url: `https://www.douyin.com/video/${awemeId}`,
          message: "获取音频URL成功"
        }
      }
    }
    return {
      success: false,
      message: "没有检测到音频源",
      mediaType: awemeDetail.media_type
    }
  } catch (error) {
    console.error("获取视频详情失败:", error)
    return {
      success: false,
      message: `获取视频详情失败: ${error.message}`,
      error: error.message
    }
  }
}

// 使用 useMessage hook 的组件
const QueryTextAnywhere = () => {
  useMessage(async (req, res) => {
    console.log("收到请求:", req.name)
    if (req.name === "query-comments") {
      const comments = parseComments()
      res.send(JSON.stringify(comments))
    } else if (req.name === "query-dy-video-detail") {
      const awemeId = parseDouyinUrl()
      if (awemeId) {
        const result = await queryDyVideoDetail(awemeId)
        res.send(result)
      } else {
        res.send({
          success: false,
          message: "无法从URL中获取视频ID"
        })
      }
    } else if (req.name === "get-page-info") {
      const pageInfo = getPageInfo()
      res.send({
        success: true,
        data: pageInfo
      })
    }
  })

  return null // 这个组件不需要渲染任何内容
}

export default QueryTextAnywhere

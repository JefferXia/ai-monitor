import type { PlasmoCSConfig } from "plasmo"

export const config: PlasmoCSConfig = {
  all_frames: true,
  matches: ["https://eye.ultimateaixxx.vip/login?*"]
}

// 检查URL参数中是否包含wechat_user
function checkWechatUserParam() {
  const urlParams = new URLSearchParams(window.location.search)
  const wechatUser = urlParams.get('wechat_user')
  
  if (wechatUser) {
    const userInfo = JSON.parse(decodeURIComponent(wechatUser))
    
    // 发送登录成功消息到扩展
    try {
      chrome.runtime.sendMessage({
        type: "LOGIN_SUCCESS",
        userInfo: userInfo
      })
      console.log("微信登录成功消息已发送:", userInfo)
    } catch (error) {
      console.error("发送登录成功消息失败:", error)
    }
  }
}

// 页面加载完成后检查URL参数
window.addEventListener("load", () => {
  console.log("页面加载完成，开始检查微信用户参数")
  checkWechatUserParam()
})


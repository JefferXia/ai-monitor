import LogoIcon from "@/assets/icon.png"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"

interface LoginFormProps extends React.ComponentPropsWithoutRef<"div"> {
  onLoginSuccess?: (userData: any) => void
}

export function WechatLoginPage({
  className,
  onLoginSuccess,
  ...props
}: LoginFormProps) {
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  useEffect(() => {
    // 原来的消息监听逻辑（已注释）
    // const messageListener = async (
    //   message: any,
    //   sender: any,
    //   sendResponse: any
    // ) => {
    //   if (message.type === "LOGIN_SUCCESS" && message.userInfo) {
    //     onLoginSuccess?.({
    //       userId: message.userInfo.userId || "",
    //       userName: message.userInfo.nickname || "",
    //       phone: message.userInfo.phone || "",
    //       balance: message.userInfo.balance || 0,
    //       isFirstLogin: message.userInfo.isFirstLogin || false
    //     })
    //     setIsLoggedIn(true)
    //   }
    // }
    // chrome.runtime.onMessage.addListener(messageListener)
    // return () => {
    //   chrome.runtime.onMessage.removeListener(messageListener)
    // }

    // 新的实时监听登录状态逻辑
    const checkLoginStatus = async () => {
      try {
        const response = await fetch("https://eye.ultimateai.vip/api/session", {
          method: "GET",
          credentials: "include", // 包含cookies
          headers: {
            "Content-Type": "application/json"
          }
        })

        if (response.ok) {
          const data = await response.json()

          // 检查是否登录成功
          if (data.success && data.authenticated && data.user) {
            onLoginSuccess?.({
              userId: data.user.id || "",
              userName: data.user.name || "",
              phone: data.user.phone || "",
              balance: data.user.balance || 0, // API中没有balance字段，设为0
              grade: data.user.grade || "V0",
              isFirstLogin: data.user.isFirstLogin || false // API中没有isFirstLogin字段，设为false
            })
            setIsLoggedIn(true)
            return true // 登录成功，停止轮询
          }
        }
      } catch (error) {
        console.log("检查登录状态失败:", error)
      }
      return false // 未登录，继续轮询
    }

    // 立即检查一次
    checkLoginStatus()

    // 设置定时器，每2秒检查一次登录状态
    const interval = setInterval(async () => {
      const isLoggedIn = await checkLoginStatus()
      if (isLoggedIn) {
        clearInterval(interval) // 登录成功后停止轮询
      }
    }, 3000)

    // 清理函数
    return () => {
      clearInterval(interval)
    }
  }, [onLoginSuccess])

  const handleLogin = () => {
    chrome.tabs.create({
      url: "https://eye.ultimateai.vip/login"
    })
  }

  if (isLoggedIn) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center space-y-4 bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 p-4">
        <div className="flex flex-col items-center space-y-4 rounded-lg bg-white/10 p-8 backdrop-blur-sm">
          <div className="text-5xl text-green-400">✓</div>
          <h2 className="bg-gradient-to-r from-blue-400 via-purple-500 to-cyan-400 bg-clip-text text-2xl font-bold text-transparent">
            登录成功
          </h2>
          <p className="text-blue-100/80">您已成功登录极效火眼</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center space-y-4 bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 p-4">
      <div className="">
        <img
          src={LogoIcon}
          alt="logo"
          className="relative h-16 w-16 rounded-lg shadow-lg"
        />
      </div>
      <div className="bg-gradient-to-r from-blue-400 via-purple-500 to-cyan-400 bg-clip-text text-3xl font-bold text-transparent">
        极效火眼
      </div>
      <div className="text-lg font-medium text-blue-100/80">
        轻松处理繁杂的网页任务
      </div>
      <div className="relative pt-5">
        <Button
          className="h-10 transform border-0 bg-gradient-to-r from-blue-500 to-purple-600 px-7 text-lg font-semibold shadow-lg transition-all duration-300 hover:scale-105 hover:from-blue-600 hover:to-purple-700 hover:shadow-xl"
          onClick={handleLogin}>
          去登录
        </Button>
      </div>
    </div>
  )
}

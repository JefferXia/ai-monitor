import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { sendToBackground } from "@plasmohq/messaging"
import LogoIcon from "@/assets/icon.png"

interface LoginFormProps extends React.ComponentPropsWithoutRef<"div"> {
  onLoginSuccess?: (userData: any) => void
}

export function LoginPage({
  className,
  onLoginSuccess,
  ...props
}: LoginFormProps) {
  const [showLogin, setShowLogin] = useState(false)
  const [step, setStep] = useState<1 | 2>(1)

  const [phone, setPhone] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const [shopUrl, setShopUrl] = useState("")
  const [shopName, setShopName] = useState("")
  const [detecting, setDetecting] = useState(false)
  const [error, setError] = useState("")

  function isShopHomeUrl(url: string | undefined): boolean {
    if (!url) return false
    try {
      const u = new URL(url)
      const host = u.hostname
      const path = u.pathname

      if (/^shop\d+\.taobao\.com$/.test(host)) {
        return true
      }

      if (/^[^.]+\.tmall\.(com|hk)$/.test(host)) {
        if (/^\/shop\/view_shop\.htm$/.test(path) || path === "/") {
          return true
        }
      }

      if (host === "mall.jd.com" && /^\/index-\d+\.html$/.test(path)) {
        return true
      }

      if (host === "shop.m.jd.com" && !!u.searchParams.get("shopId")) {
        return true
      }

      return false
    } catch {
      return false
    }
  }

  function extractShopName(title: string): string {
    if (!title) return ""
    let result = title.trim()
    result = result.replace(/^(首页|店铺首页|主页)\s*[-–—]\s*/i, "")
    result = result.replace(/\s*[-–—]\s*(淘宝网|淘宝|天猫|Tmall|京东|JD\.com).*$/i, "")
    return result.trim()
  }

  const handleDetectShop = async () => {
    setDetecting(true)
    setError("")
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
      const tab = tabs?.[0]
      const tabUrl = tab?.url
      const tabTitle = tab?.title || ""
      if (!isShopHomeUrl(tabUrl)) {
        setError("请先打开您的店铺首页（淘宝/天猫/京东），再点击【检测店铺】")
        return
      }

      setShopUrl(tabUrl as string)
      setShopName(extractShopName(tabTitle) || "")
      setStep(2)
    } catch (e: any) {
      setError(`检测失败: ${e?.message || e}`)
    } finally {
      setDetecting(false)
    }
  }

  const handleVerifyLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!shopUrl || !shopName) {
      setError("请先完成第一步：检测店铺")
      return
    }
    if (!phone) {
      setError("请输入手机号")
      return
    }

    setIsLoading(true)
    setError("")
    try {
      const response = await sendToBackground({
        name: "shop-verify",
        body: { phone, shopName, shopUrl }
      })

      if (!response?.success) {
        throw new Error(response?.error || "登录失败")
      }

      const data = response.data || {}
      const userData = {
        phone: data.phone,
        userId: data.id,
        userName: data.name ?? shopName,
        balance: data.balance ?? 0
      }
      onLoginSuccess?.(userData)
    } catch (e: any) {
      setError(e?.message || "登录失败")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      {!showLogin ? (
        <div className="relative flex justify-center items-center h-[100vh] px-4 overflow-hidden">
          {/* 科技感背景 */}
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.1),transparent_50%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_80%,rgba(147,51,234,0.1),transparent_50%)]" />
          
          {/* 动态网格背景 */}
          <div className="absolute inset-0 opacity-20">
            <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.1)_1px,transparent_1px)] bg-[size:20px_20px]" />
          </div>
          
          <Card className="relative w-full max-w-sm backdrop-blur-sm bg-white/10 border-white/20 shadow-2xl">
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-white/10 rounded-lg" />
            <CardHeader className="relative items-center text-center mb-10">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full blur-lg opacity-50 animate-pulse" />
                <img src={LogoIcon} alt="logo" className="relative w-16 h-16 rounded-lg shadow-lg" />
              </div>
              <CardTitle className="relative text-3xl mt-4 font-bold bg-gradient-to-r from-blue-400 via-purple-500 to-cyan-400 bg-clip-text text-transparent">
                极效火眼
              </CardTitle>
              <CardDescription className="relative text-blue-100/80 text-lg font-medium">
                AI自动化托管网页监控任务
              </CardDescription>
            </CardHeader>
            <CardContent className="relative">
              <Button 
                className="w-full h-12 text-lg font-semibold bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 border-0 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300" 
                onClick={() => setShowLogin(true)}
              >
                去登录
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="relative min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 p-4">
          {/* 背景装饰 */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(59,130,246,0.1),transparent_50%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(147,51,234,0.1),transparent_50%)]" />
          
          <Card className="relative max-w-2xl mx-auto backdrop-blur-sm bg-white/10 border-white/20 shadow-2xl">
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-white/10 rounded-lg" />
            <CardHeader className="relative">
              <CardTitle className="relative text-3xl font-bold bg-gradient-to-r from-blue-400 via-purple-500 to-cyan-400 bg-clip-text text-transparent">
                登录
              </CardTitle>
            </CardHeader>
            <CardContent className="relative">
              <div className="flex flex-col gap-8">
                <div className="flex items-start gap-3">
                  <div className={`relative mt-0.5 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                    step >= 1 
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg shadow-blue-500/50' 
                      : 'bg-gray-200/50 text-gray-500'
                  }`}>
                    {step >= 1 && (
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full animate-ping opacity-75" />
                    )}
                    1
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-white text-lg">打开您的淘宝/天猫/京东店铺</div>
                    <div className="text-blue-100/70 mt-2">请先在浏览器中打开您的店铺首页，然后点击下方"检测店铺"自动识别店铺信息</div>
                    <div className="mt-5 flex flex-col gap-3">
                      <Button 
                        className="w-32 h-10 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 border-0 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300" 
                        onClick={handleDetectShop} 
                        disabled={detecting}
                      >
                        {detecting ? '检测中...' : '检测店铺'}
                      </Button>
                      {shopName && (
                        <div className="text-sm text-cyan-300 font-medium bg-cyan-500/10 px-3 py-2 rounded-lg border border-cyan-500/20">
                          已识别：{shopName}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="ml-4 border-l-2 border-gradient-to-b from-blue-500/50 to-purple-500/50 pl-8 -mt-3" />
                
                <div className="flex items-start gap-3">
                  <div className={`relative mt-0.5 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                    step >= 2 
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg shadow-blue-500/50' 
                      : 'bg-gray-200/50 text-gray-500'
                  }`}>
                    {step >= 2 && (
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full animate-ping opacity-75" />
                    )}
                    2
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-white text-lg">输入手机号并登录</div>
                    <div className="text-blue-100/70 mt-2">请输入正确的手机号，以后验证码将发送到该手机号</div>
                    <form onSubmit={handleVerifyLogin} className="mt-5 space-y-4">
                      <div className="">
                        <Input
                          id="phone"
                          type="tel"
                          placeholder="你的手机号"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          disabled={!shopUrl}
                          required
                          className="h-12 bg-white/10 border-white/20 text-white placeholder:text-blue-100/50 focus:bg-white/20 focus:border-blue-400/50 transition-all duration-300"
                        />
                      </div>
                      <Button 
                        type="submit" 
                        className="w-full h-12 text-lg font-semibold bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 border-0 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300" 
                        disabled={isLoading || !shopUrl}
                      >
                        {isLoading ? "登录中..." : "登录"}
                      </Button>
                    </form>
                  </div>
                </div>

                {error && (
                  <div className="relative p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-300 text-sm backdrop-blur-sm">
                    <div className="absolute inset-0 bg-gradient-to-r from-red-500/5 to-red-600/5 rounded-lg" />
                    <span className="relative">{error}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  )
}
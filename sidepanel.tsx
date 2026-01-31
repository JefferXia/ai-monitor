import { useTabListener } from "@/lib/hooks/useTabListener"
import { pointService } from "@/lib/point-service"
import { extractProductId } from "@/lib/utils"
import Markdown from "markdown-to-jsx"
import { useEffect, useState } from "react"

import { sendToBackground, sendToContentScript } from "@plasmohq/messaging"
import { Storage } from "@plasmohq/storage"

import "globals.css"

import { captureToBlobs } from "@/components/capture-api"
import Header from "@/components/Header"
import EmptyBox from "@/components/no-content"
// import { OnboardingGuide } from "@/components/OnboardingGuide"
import HomeNew from "@/components/pages/home-new"
import { WechatLoginPage } from "@/components/pages/login-wechat"
import ProfilePage from "@/components/pages/profile"
import { RechargeForm } from "@/components/pages/recharge"
import { Video2TextContainer } from "@/components/pages/video2text"
// import Sidebar from "@/components/Sidebar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { RefreshCcw } from "lucide-react"

const storage = new Storage()

interface UserSession {
  phone: string
  userId: string
  userName: string
  balance: number
  grade?: string
}

function IndexSidePanel() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [userSession, setUserSession] = useState<UserSession | null>(null)
  const [selectedInterface, setSelectedInterface] = useState("wei")
  const [progress, setProgress] = useState(0)
  const [showSplitWarning, setShowSplitWarning] = useState(false)
  const [screenshotCount, setScreenshotCount] = useState(0)
  const [isSuccess, setIsSuccess] = useState(false)
  const [currentPage, setCurrentPage] = useState("home") // 默认显示页面

  // 使用自定义 hook 监听标签页变化
  const { currentTab, isTabLoading } = useTabListener()

  // 新增状态变量用于报告获取功能
  const [reportStep, setReportStep] = useState(0)
  const [reportData, setReportData] = useState("")
  const [reportError, setReportError] = useState("")
  const [productId, setProductId] = useState("")

  // 新手引导相关状态
  const [showOnboarding, setShowOnboarding] = useState(false)

  // 检查storage中的session和新手引导状态
  useEffect(() => {
    const checkSession = async () => {
      try {
        const session = (await storage.get("userSession")) as UserSession | null

        if (session) {
          setUserSession(session)
          setIsLoggedIn(true)
        }
      } catch (e) {
        setIsLoggedIn(false)
        setUserSession(null)
      }
    }

    checkSession()
  }, [])

  // 处理登录成功
  const handleLoginSuccess = async (userData: any) => {
    try {
      const { isFirstLogin, ...rest } = userData
      // 设置session到storage，包含过期时间（24小时后）
      const sessionData: UserSession = {
        ...rest
      }
      await storage.set("userSession", sessionData)
      setUserSession(sessionData)
      setIsLoggedIn(true)

      // 检查是否完成过新手引导
      // const onboardingCompleted = await storage.get("onboardingCompleted")
      if (isFirstLogin) {
        // setShowOnboarding(true)
      }
    } catch (e) {
      console.error("保存session失败:", e)
    }
  }

  // 处理新手引导完成
  const handleOnboardingComplete = async () => {
    try {
      await storage.set("onboardingCompleted", true)
      setShowOnboarding(false)
    } catch (e) {
      console.error("保存新手引导状态失败:", e)
    }
  }

  // 处理登出
  const handleLogout = async () => {
    try {
      await storage.remove("userSession")
      setUserSession(null)
      setIsLoggedIn(false)
      setCurrentPage("home") // 登出时回到分析页面
    } catch (e) {
      console.error("清除session失败:", e)
    }
  }

  // 处理导航
  const handleNavigate = (page: string) => {
    // 切换页面
    setCurrentPage(page)
  }

  // 返回首页
  const handleBackToHome = () => {
    setCurrentPage("home")
  }

  // 获取检测报告
  const handleGetReport = async (id?: string) => {
    setReportError("")

    try {
      const response = await sendToBackground({
        name: "feishu-get",
        body: {
          userId: userSession?.userId,
          page_size: 10,
          filter: {
            conjunction: "and",
            conditions: [
              {
                field_name: "商品ID",
                operator: "is",
                value: [id || productId]
              }
            ]
          }
        }
      })

      if (response.success) {
        if (response.data?.items.length > 0) {
          const firstItem = response.data?.items[0]
          const reportField = firstItem.fields["检测报告"]
          if (!reportField) {
            setReportError("暂无检测报告，一般生成时间在1-3分钟")
            return false
          }
          setReportData(reportField[0].text)

          return true
        }
      } else {
        setReportError(`获取报告失败: ${response.error}`)
        return false
      }
    } catch (error) {
      console.error("获取报告过程中发生错误:", error)
      setReportError(`获取报告失败: ${error.message}`)
      return false
    }
  }

  // 启动报告轮询检查
  const startReportPolling = (id: string) => {
    const POLL_INTERVAL = 30000 // 30秒
    const MAX_POLLS = 12 // 最大轮询次数
    let pollCount = 0

    const pollReport = async () => {
      pollCount += 1
      if (pollCount === 1) {
        setReportStep(1)
      } else if (pollCount === 2) {
        setReportStep(2)
      } else if (pollCount === 3) {
        setReportStep(3)
      }
      try {
        const gotReport = await handleGetReport(id)

        // 如果获取到报告或达到最大轮询次数，停止轮询
        if (gotReport || pollCount >= MAX_POLLS) {
          return
        }

        // 重置倒计时并继续下次轮询
        setTimeout(pollReport, POLL_INTERVAL)
      } catch (error) {
        console.error("轮询报告时发生错误:", error)
      }
    }

    // 延迟首次轮询
    setTimeout(pollReport, POLL_INTERVAL)
  }

  // 检查积分余额
  const handleGetPoint = async () => {
    try {
      const result = await pointService.checkCurrentUserBalance(true)

      if (result.success) {
        // 更新本地状态
        const updatedSession = await pointService.getUserSession()
        if (updatedSession) {
          setUserSession(updatedSession)
        }
        return result.balance
      } else {
        setError(`检查积分余额失败: ${result.error}`)
        return null
      }
    } catch (error) {
      console.error("发生错误:", error)
      return null
    }
  }

  // 获取模块标题
  const getModuleTitle = () => {
    switch (selectedInterface) {
      case "wei":
        return "违规检测"
      case "ping":
        return "评价挖品"
      case "xiaohongshu":
        return "追踪竞品"
      case "zhibo":
        return "直播盯盘"
      case "video2text":
        return "短视频拆解"
      default:
        return "AI智能分析"
    }
  }

  // 截取报告内容（V0用户只显示前几行）
  const getLimitedReportContent = (content: string) => {
    // 对于V0用户，只显示前3行内容
    const lines = content.split("\n")
    const limitedLines = lines.slice(0, 5)
    return limitedLines.join("\n") + "\n\n..."
  }

  // 刷新用户数据
  const refreshUserData = async () => {
    try {
      const response = await sendToBackground({
        name: "user-details",
        body: {
          user_id: userSession.userId
        }
      })

      if (response.success && response.data) {
        // 同步更新storage中的userSession
        const updatedSession = {
          ...userSession,
          grade: response.data.data.grade || userSession.grade,
          balance: response.data.data.balance || userSession.balance
        }
        await storage.set("userSession", updatedSession)
        setUserSession(updatedSession)
      }
    } catch (error) {
      console.error("刷新用户数据失败:", error)
    }
  }

  const handleCaptureAndUpload = async () => {
    setIsLoading(true)
    setError("")
    setIsSuccess(false)
    setProgress(0)
    setShowSplitWarning(false)
    setScreenshotCount(0)
    setReportData("")

    try {
      // Get current active tab
      const tabs = await chrome.tabs.query({
        active: true,
        currentWindow: true
      })
      const tab = tabs[0]

      if (!tab) {
        throw new Error("无法检测当前标签页，请打开商品详情页")
      }

      // Extract product ID from URL
      const detailId = extractProductId(tab.url)
      if (!detailId) {
        throw new Error("请打开商品详情页再进行检测")
      }
      await setProductId(detailId)

      const myPoint = await handleGetPoint()
      if (myPoint < 100) {
        setError("余额不足，请充值")
        setIsLoading(false)
        return
      }

      const isReport = await handleGetReport(detailId)
      if (isReport) {
        setIsLoading(false)
        setIsSuccess(true)
        return
      }

      // Start capture process
      captureToBlobs(
        tab,
        async (blobs) => {
          console.log("blobs", blobs)
          if (blobs && blobs.length > 0) {
            try {
              // Convert Blob to ArrayBuffer for message passing
              const arrayBuffer = await blobs[0].arrayBuffer()

              // Send message to background script for Feishu upload using @plasmohq/messaging
              const response = await sendToBackground({
                name: "feishu-upload",
                body: {
                  userId: userSession?.userId,
                  blobData: Array.from(new Uint8Array(arrayBuffer)),
                  blobType: blobs[0].type,
                  fileName: "screenshot_" + Date.now() + ".jpeg",
                  tabTitle: tab.title,
                  tabUrl: tab.url,
                  phone: userSession.phone,
                  productId: detailId
                }
              })

              if (response.success) {
                setIsLoading(false)
                setIsSuccess(true)

                // 启动报告轮询
                startReportPolling(detailId)

                console.log("Upload successful:", response.data)
              } else {
                setError(`上传失败: ${response.error}`)
                setIsLoading(false)
              }
            } catch (error) {
              console.error("上传过程中发生错误:", error)
              setError(`上传失败: ${error.message}`)
              setIsLoading(false)
            }
          } else {
            setError("截图失败：未获取到图片数据")
            setIsLoading(false)
          }
        },
        (error) => {
          console.log("captureToBlobs error", error)
          setError(`截图失败: ${error}`)
          setIsLoading(false)
        },
        (complete) => {
          if (complete === 0) {
            setProgress(0)
          } else {
            setProgress(complete * 100)
          }
        },
        () => {
          setShowSplitWarning(true)
          setScreenshotCount(2) // Assuming split into 2 images, adjust as needed
        }
      )
    } catch (error) {
      console.error("截图上传过程中发生错误:", error)
      setError(`${error.message}`)
      setIsLoading(false)
    }
  }

  return (
    <>
      {!isLoggedIn ? (
        <WechatLoginPage onLoginSuccess={handleLoginSuccess} />
      ) : (
        <div className="relative min-h-screen">
          {/* <Sidebar onLogout={handleLogout} onNavigate={handleNavigate} /> */}
          {currentPage === "home" && (
            <HomeNew setCurrentPage={setCurrentPage} />
          )}
          {currentPage === "detail" && (
            <div className="flex flex-col">
              <Header title="违规检测" />

              {selectedInterface === "wei" && (
                <div className="border-b border-yellow-200 bg-yellow-50 p-3">
                  <div className="flex items-center">
                    <span className="text-sm text-yellow-600">💰</span>
                    <span className="ml-2 text-sm font-medium text-yellow-800">
                      每次检测扣除100积分
                    </span>
                  </div>
                </div>
              )}

              {/* Interface content based on selection */}
              {selectedInterface === "wei" && (
                <div className="space-y-4 p-4">
                  {/* 当前页面显示模块 */}
                  <div className="rounded-lg bg-gray-100 p-4">
                    {/* 步骤指示器和标题 */}
                    <div className="mb-4 flex items-center">
                      <h3 className="text-lg font-bold text-gray-800">
                        当前数据源
                      </h3>
                    </div>

                    {/* 分隔线 */}
                    <div className="mb-4 h-px bg-gray-200"></div>

                    {/* 当前页面信息 */}
                    {currentTab && (
                      <div className="flex items-center space-x-3">
                        <div className="flex h-4 w-4 items-center justify-center">
                          {!currentTab.favIconUrl ? (
                            <div className="h-4 w-4 animate-spin rounded-full border-b-2 border-blue-500"></div>
                          ) : (
                            <img
                              src={currentTab.favIconUrl}
                              alt="favicon"
                              className="h-4 w-4"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs text-gray-500">
                            {currentTab.title || "页面加载中..."}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-center">
                    <Button
                      disabled={isLoading}
                      onClick={handleCaptureAndUpload}
                      // className={`social-button ${isLoading ? "hover" : ""} bg-gradient-to-r from-blue-500 to-purple-600 text-lg font-semibold shadow-lg transition-all duration-300`}>
                      className="w-full bg-gradient-to-r from-blue-500 to-purple-600 py-6 text-xl font-semibold shadow-lg transition-all duration-300 hover:from-blue-600 hover:to-purple-700 hover:shadow-xl">
                      {isLoading ? (
                        <span className="text-sm font-semibold tracking-wide opacity-90">
                          检测中
                        </span>
                      ) : (
                        <span className="text-sm font-semibold tracking-wide">
                          开始检测
                        </span>
                      )}
                    </Button>
                  </div>

                  {/* 进度显示 */}
                  {isLoading && (
                    <div className="space-y-2">
                      <div className="h-2 w-full rounded-full bg-gray-200">
                        <div
                          className="h-2 rounded-full bg-purple-600 transition-all duration-300"
                          style={{ width: `${progress}%` }}></div>
                      </div>
                      {/* <p className="text-sm text-gray-600">
                      正在进行屏幕截图，截取的图片将同步到多维表格进行分析，请等待进度条完成。
                    </p> */}
                    </div>
                  )}

                  {/* 分割图片警告 */}
                  {/* {showSplitWarning && (
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded text-yellow-800 text-sm">
                    注意：您的页面过大，Chrome浏览器无法将其全部捕获成一张图片。它将被分割成 {screenshotCount} 张图片
                  </div>
                )} */}

                  {/* 错误信息 */}
                  {error && (
                    <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                      <p>{error}</p>
                      {error.includes("余额不足") && (
                        <div className="mt-4">
                          <Button
                            onClick={() => {
                              handleNavigate("recharge")
                            }}>
                            去充值
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 成功信息 */}
                  {isSuccess && (
                    <div className="space-y-4">
                      {!reportData && (
                        <>
                          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                            <div className="mb-3 flex items-center">
                              <div className="mr-3 flex h-8 w-8 items-center justify-center rounded-full bg-purple-500">
                                <div className="h-3 w-3 rounded-full bg-white"></div>
                              </div>
                              <div>
                                <h3 className="text-lg font-semibold text-gray-800">
                                  AI 智能分析中
                                </h3>
                                <p className="text-sm text-gray-600">
                                  一般1-3分钟，请耐心等待...
                                </p>
                              </div>
                            </div>

                            {/* 分析步骤 */}
                            <div className="space-y-3">
                              <div className="flex items-center">
                                <div className="mr-3 h-2 w-2 rounded-full bg-blue-500"></div>
                                <span className="text-sm">
                                  进行商品图文信息识别
                                </span>
                              </div>

                              <div className="flex items-center">
                                {reportStep === 0 ? (
                                  <div className="mr-3 h-2 w-2 animate-spin rounded-full border-b-2 border-blue-500"></div>
                                ) : (
                                  <div className="mr-3 h-2 w-2 rounded-full bg-blue-500"></div>
                                )}
                                <span className="text-sm">
                                  分析商品所处行业的法规
                                </span>
                              </div>

                              {reportStep > 0 && (
                                <div className="flex items-center">
                                  {reportStep === 1 ? (
                                    <div className="mr-3 h-2 w-2 animate-spin rounded-full border-b-2 border-blue-500"></div>
                                  ) : (
                                    <div className="mr-3 h-2 w-2 rounded-full bg-purple-500"></div>
                                  )}
                                  <span className="text-sm">
                                    计算文案的违规风险程度
                                  </span>
                                </div>
                              )}

                              {reportStep > 1 && (
                                <div className="flex items-center">
                                  <div className="mr-3 h-2 w-2 animate-spin rounded-full border-b-2 border-blue-500"></div>
                                  <span className="text-sm">
                                    正在努力生成检测报告...
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                          {reportStep > 1 && (
                            <div className="mt-6 space-y-3">
                              <div className="flex items-center justify-start">
                                <Skeleton className="mr-2 h-4 w-4 rounded-full" />
                                <Skeleton className="h-4 w-48" />
                              </div>
                              <div className="flex items-center justify-start">
                                <Skeleton className="mr-2 h-4 w-4 rounded-full" />
                                <Skeleton className="h-4 w-40" />
                              </div>
                              <div className="flex items-center justify-start">
                                <Skeleton className="mr-2 h-4 w-4 rounded-full" />
                                <Skeleton className="h-4 w-44" />
                              </div>
                            </div>
                          )}
                        </>
                      )}

                      {/* 报告错误信息 */}
                      {/* {reportError && (
                        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                          {reportError}
                        </div>
                      )} */}

                      {/* 报告数据显示 */}
                      {reportData && (
                        <div className="relative rounded border border-gray-200 bg-gray-50 p-4">
                          <h4 className="mb-2 text-base font-medium text-gray-800">
                            检测报告
                          </h4>
                          <div className="markdown-content text-sm">
                            <Markdown
                              options={{
                                forceBlock: true // 让解析更接近 GFM
                              }}>
                              {userSession?.grade === "V0"
                                ? getLimitedReportContent(reportData)
                                : reportData}
                            </Markdown>
                          </div>

                          {/* V0用户限制显示 */}
                          {userSession?.grade === "V0" && (
                            <>
                              {/* 底部毛玻璃覆盖层 */}
                              <div className="absolute bottom-0 left-0 right-0 rounded-b border-t border-gray-200/50 bg-white/50 backdrop-blur-sm">
                                <div className="flex items-center justify-between p-3">
                                  <div className="flex items-center space-x-2">
                                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100">
                                      <svg
                                        className="h-4 w-4 text-gray-600"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24">
                                        <path
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                          strokeWidth={2}
                                          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                                        />
                                      </svg>
                                    </div>
                                    <span className="text-sm font-medium text-gray-700">
                                      付费查看完整报告
                                    </span>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <Button
                                      onClick={() => {
                                        chrome.tabs.create({
                                          url: "https://eye.ultimateai.vip/recharge"
                                        })
                                      }}
                                      className="rounded-md bg-blue-600 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700">
                                      立即充值
                                    </Button>
                                    <Button
                                      onClick={refreshUserData}
                                      variant="outline"
                                      size="icon">
                                      <RefreshCcw />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
              {selectedInterface === "ping" && (
                <EmptyBox text="功能正在开发中，敬请期待..." />
              )}
              {selectedInterface === "xiaohongshu" && (
                <EmptyBox text="功能正在开发中，敬请期待..." />
              )}
              {selectedInterface === "zhibo" && (
                <EmptyBox text="功能正在开发中，敬请期待..." />
              )}
              {selectedInterface === "video2text" && <Video2TextContainer />}
            </div>
          )}
          {currentPage === "profile" && (
            <ProfilePage
              userSession={userSession}
              onNavigate={handleNavigate}
            />
          )}
          {currentPage === "recharge" && (
            <RechargeForm
              userId={userSession?.userId}
              onRechargeSuccess={() => {
                handleNavigate("profile")
              }}
              onRechargeError={(error) => {
                console.error("充值失败:", error)
              }}
            />
          )}
          {currentPage === "home" && (
            <div className="fixed bottom-0 left-0 h-10 w-full text-sm text-gray-500">
              <div className="flex items-center justify-center">
                <span>有疑问？</span>
                <Button
                  className="px-0 text-blue-500"
                  variant="link"
                  onClick={() => {
                    chrome.tabs.create({
                      url: "https://eye.ultimateai.vip/#contact"
                    })
                  }}>
                  请联系我们
                </Button>
              </div>
            </div>
          )}

          {/* 新手引导组件 */}
          {/* <OnboardingGuide
            isVisible={showOnboarding}
            onComplete={handleOnboardingComplete}
            onNavigate={(interfaceType, page) => {
              setSelectedInterface(interfaceType)
              setCurrentPage(page)
            }}
          /> */}
        </div>
      )}
    </>
  )
}

export default IndexSidePanel

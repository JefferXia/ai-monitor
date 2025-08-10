import { useState, useEffect } from "react"
import { Storage } from "@plasmohq/storage"
import { sendToBackground } from "@plasmohq/messaging"
import { extractProductId } from "@/lib/utils"
import Markdown from "markdown-to-jsx"

import "globals.css"
import Sidebar from "@/components/Sidebar"
import { LoginForm } from "@/components/login-form"
import Home from "@/components/pages/home"
import Header from "@/components/Header"
import EmptyBox from "@/components/no-content"
import { Button } from "@/components/ui/button"
import { captureToBlobs } from "@/components/capture-api"

const storage = new Storage()

interface UserSession {
  phone: string
  token: string
  userId: string
  userName: string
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
  
  // 新增状态变量用于报告获取功能
  const [countdown, setCountdown] = useState(30) // 倒计时30秒
  const [isCountdownActive, setIsCountdownActive] = useState(false)
  const [isGettingReport, setIsGettingReport] = useState(false)
  const [reportData, setReportData] = useState('')
  const [reportError, setReportError] = useState("")
  const [productId, setProductId] = useState("")

  // 检查storage中的session
  useEffect(() => {
    const checkSession = async () => {
      try {
        const session = await storage.get("userSession") as UserSession | null
        if (session) {
          setUserSession(session)
          setIsLoggedIn(true)
        }
      } catch (e) {
        console.error("检查session失败:", e)
        setIsLoggedIn(false)
        setUserSession(null)
      }
    }

    checkSession()
  }, [])

  // 倒计时功能
  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isCountdownActive && countdown > 0) {
      interval = setInterval(() => {
        setCountdown(prev => prev - 1)
      }, 1000)
    } else if (countdown === 0) {
      setIsCountdownActive(false)
    }
    return () => clearInterval(interval)
  }, [isCountdownActive, countdown])

  // 处理登录成功
  const handleLoginSuccess = async (userData: any) => {
    try {
      // 设置session到storage，包含过期时间（24小时后）
      const sessionData: UserSession = {
        ...userData,
      }
      await storage.set("userSession", sessionData)
      setUserSession(sessionData)
      setIsLoggedIn(true)
    } catch (e) {
      console.error("保存session失败:", e)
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
    setIsGettingReport(true)
    setReportError("")
    
    try {
      const response = await sendToBackground({
        name: "feishu-get",
        body: {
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
          },
        }
      })
      
      if (response.success) {
        if(response.data?.items.length === 0) {
          setReportError("暂无检测报告")
          return false
        }
        setReportData(response.data?.items[0]?.fields["检测报告"][0].text)
        console.log("获取报告成功:", response.data)
        return true
      } else {
        setReportError(`获取报告失败: ${response.error}`)
        return false
      }
    } catch (error) {
      console.error("获取报告过程中发生错误:", error)
      setReportError(`获取报告失败: ${error.message}`)
      return false
    } finally {
      setIsGettingReport(false)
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
        return "追踪达人"
      case "zhibo":
        return "直播盯盘"
      default:
        return "AI智能分析"
    }
  }

  const handleCaptureAndUpload = async () => {
    setIsLoading(true)
    setError("")
    setIsSuccess(false)
    setProgress(0)
    setShowSplitWarning(false)
    setScreenshotCount(0)
    setReportData('')

    try {
      // Get current active tab
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
      const tab = tabs[0]
      
      if (!tab) {
        throw new Error("无法获取当前标签页")
      }

      // Extract product ID from URL
      const detailId = extractProductId(tab.url)
      await setProductId(detailId)
      if (!detailId) {
        throw new Error("无法从URL中提取商品ID");
      }

      const isReport = await handleGetReport(detailId)
      if(isReport) {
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
                  blobData: Array.from(new Uint8Array(arrayBuffer)),
                  blobType: blobs[0].type,
                  fileName: "screenshot_" + Date.now() + ".jpeg",
                  tabTitle: tab.title,
                  tabUrl: tab.url,
                  phone: userSession.phone,
                  productId: productId
                }
              })
              
              if (response.success) {
                setIsLoading(false)
                setIsSuccess(true)
                
                // 启动倒计时
                setCountdown(30)
                setIsCountdownActive(true)
                setReportData('')
                setReportError("")
                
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
      setError(`操作失败: ${error.message}`)
      setIsLoading(false)
    }
  }

  return (
    <>
    {!isLoggedIn ? (
      <LoginForm onLoginSuccess={handleLoginSuccess} />
    ) : (
      <div>
        <Sidebar 
          onLogout={handleLogout} 
          onNavigate={handleNavigate}
        />
        {currentPage === "home" && (
          <Home 
            setSelectedInterface={setSelectedInterface}
            setCurrentPage={setCurrentPage}
          />
        )} 
        {currentPage === "detail" && (
          <div className="flex flex-col">
            <Header title={getModuleTitle()} onBack={handleBackToHome} />

            {/* Interface content based on selection */}
            {selectedInterface === "wei" && (
              <div className="p-4 space-y-4">
                <Button 
                  onClick={handleCaptureAndUpload}
                  disabled={isLoading}
                  className="w-full"
                >
                  {isLoading ? "检测中..." : "违规检测"}
                </Button>
                
                {/* 进度显示 */}
                {isLoading && (
                  <div className="space-y-2">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-purple-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                    <p className="text-sm text-gray-600">
                      正在进行屏幕截图，截取的图片将同步到多维表格进行分析，请等待进度条完成。
                    </p>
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
                  <div className="p-3 bg-red-50 border border-red-200 rounded text-red-800 text-sm">
                    {error}
                  </div>
                )}
                
                {/* 成功信息 */}
                {isSuccess && (
                  <div className="space-y-4">
                    {/* 成功提示 */}
                    <div className="p-4 bg-green-50 border border-green-200 rounded text-center">
                      <div className="mx-auto w-12 h-12 bg-green-500 rounded-full flex items-center justify-center mb-2">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <p className="text-green-800 font-bold">同步成功！</p>
                      <p className="text-green-600 text-sm mt-1">详情信息已成功抓取同步到飞书多维表格</p>
                    </div>

                    {/* 后台处理提示 - 只在未获取报告时显示 */}
                    {!reportData && (
                      <div className="p-4 bg-blue-50 border border-blue-200 rounded">
                        <div className="flex items-center justify-center mb-2">
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500 mr-2"></div>
                          <p className="text-blue-800 font-medium">后台正在处理中...</p>
                        </div>
                        <p className="text-blue-600 text-sm text-center">
                          AI正在分析您的页面文案，请耐心等待处理完成
                        </p>
                        
                        {/* 获取报告按钮和倒计时 */}
                        <div className="mt-4 text-center">
                          <Button
                            onClick={() => handleGetReport()}
                            disabled={isCountdownActive || isGettingReport}
                            variant={isCountdownActive ? "secondary" : "default"}
                            className="w-full"
                          >
                            {isGettingReport ? (
                              <>
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                获取中...
                              </>
                            ) : isCountdownActive ? (
                              `获取检测报告 (${countdown}s)`
                            ) : (
                              "获取检测报告"
                            )}
                          </Button>
                          
                          {isCountdownActive && (
                            <p className="text-blue-500 text-xs mt-2">
                              请等待 {countdown} 秒后再获取报告，确保处理完成
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* 报告错误信息 */}
                    {reportError && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded text-red-800 text-sm">
                        {reportError}
                      </div>
                    )}

                    {/* 报告数据显示 */}
                    {reportData && (
                      <div className="p-4 bg-gray-50 border border-gray-200 rounded">
                        <h4 className="font-medium text-base text-gray-800 mb-2">检测报告</h4>
                        <div className="text-sm markdown-content">
                          <Markdown
                            options={{
                              forceBlock: true, // 让解析更接近 GFM
                            }}
                          >{reportData}</Markdown>
                        </div>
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
          </div>
        )}
        {currentPage === "profile" && (
          <div className="flex flex-col">
            <Header title="我的账户" onBack={handleBackToHome} />
            {userSession && (
              <div className="text-sm text-gray-600 mt-2 p-4">
                欢迎回来，{userSession.phone}
              </div>
            )}

            {/* Profile content */}
            <div className="p-4">
              <div className="space-y-4">
                <div className="bg-white rounded-lg shadow-md p-6">
                  <h3 className="text-lg font-semibold mb-4">账户信息</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">用户ID:</span>
                      <span>{userSession?.userId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">用户名:</span>
                      <span>{userSession?.userName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">手机号:</span>
                      <span>{userSession?.phone}</span>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white rounded-lg shadow-md p-6">
                  <h3 className="text-lg font-semibold mb-4">使用统计</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">今日使用次数:</span>
                      <span>12</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">总使用次数:</span>
                      <span>248</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">注册时间:</span>
                      <span>2024-01-15</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    )}
    </>
  )
}

export default IndexSidePanel

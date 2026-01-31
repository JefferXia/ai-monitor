import { Button } from "@/components/ui/button"
import { pointService } from "@/lib/point-service"
import { cn } from "@/lib/utils"
import Markdown from "markdown-to-jsx"
import { useEffect, useState } from "react"

import { sendToBackground, sendToContentScript } from "@plasmohq/messaging"

export function Video2TextContainer({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const [csData, setCsData] = useState<any>()
  const [transcript, setTranscript] = useState<string>("")
  const [loading, setLoading] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState<string>("")
  const [step, setStep] = useState<1 | 2>(1)
  const [reportData, setReportData] = useState<string>("")
  const [reportLoading, setReportLoading] = useState(false)
  const [reportError, setReportError] = useState<string>("")

  const extractContent = async () => {
    console.log("extractContent")
    setLoading(true)
    setError("")
    setTranscript("")
    try {
      const csResponse = await sendToContentScript({
        name: "query-dy-video-detail",
        body: ""
      })
      console.log("分析结果:", csResponse)
      setCsData(csResponse)

      if (csResponse.success) {
        setShowConfirm(true)
      } else {
        setError(csResponse.message)
      }
    } catch (error) {
      console.error("获取视频数据失败:", error)
    } finally {
      setLoading(false)
    }
  }

  const confirmExtraction = async () => {
    if (!csData || !csData.audioUrl) return

    setLoading(true)
    setShowConfirm(false)
    setError("")

    try {
      // 检查积分余额是否足够
      const requiredPoints = calculatePoints(csData.audioDuration)
      const balanceCheck = await pointService.checkCurrentUserSufficientBalance(
        requiredPoints,
        true
      )

      if (!balanceCheck.success) {
        setError(`积分检查失败: ${balanceCheck.error}`)
        return
      }

      if (!balanceCheck.sufficient) {
        setError(
          `积分不足，需要${requiredPoints}积分，当前余额${balanceCheck.balance}积分`
        )
        return
      }

      const userInfo = await pointService.getUserSession()

      // 进行文案提取
      const response = await sendToBackground({
        name: "audio-to-text",
        body: {
          url: csData.audioUrl,
          amount: requiredPoints,
          userId: userInfo.userId
        }
      })

      if (response && response.transcript) {
        setTranscript(response.transcript)
        setStep(2)

        // 同步数据到多维表格（不影响主流程）
        await syncToBiable(response.transcript)
      } else {
        setError("提取文案失败，请重试")
      }
    } catch (error) {
      console.error("提取文案失败:", error)
      setError("提取文案失败，请重试")
    } finally {
      setLoading(false)
    }
  }

  const calculatePoints = (duration: number) => {
    const minutes = Math.floor(duration / 60)
    if (minutes === 0) {
      return 10
    }
    return minutes * 10
  }

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = Math.floor(seconds % 60)

    if (minutes === 0) {
      return `${remainingSeconds}秒`
    } else if (remainingSeconds === 0) {
      return `${minutes}分钟`
    } else {
      return `${minutes}分${remainingSeconds}秒`
    }
  }

  // 同步数据到多维表格
  const syncToBiable = async (transcript: string) => {
    try {
      const bitableResponse = await sendToBackground({
        name: "bitable-update",
        body: {
          videoId: csData.id,
          videoTitle: csData.title || "未知视频标题",
          videoUrl: csData.url,
          videoDuration: formatDuration(csData.audioDuration),
          transcript: transcript
        }
      })

      if (bitableResponse.success) {
        console.log("数据已同步到多维表格:", bitableResponse.data)
        return true
      } else {
        console.warn("同步到多维表格失败:", bitableResponse.error)
        return false
      }
    } catch (syncError) {
      console.error("同步到多维表格异常:", syncError)
      return false
    }
  }

  // 查询AI分析报告
  const queryReport = async () => {
    if (!csData || !csData.id) {
      setReportError("请先提取视频文案")
      return
    }

    setReportLoading(true)
    setReportError("")
    setReportData("")

    try {
      const response = await sendToBackground({
        name: "bitable-query",
        body: {
          filter: {
            conjunction: "and",
            conditions: [
              {
                field_name: "视频ID",
                operator: "is",
                value: [csData.id]
              }
            ]
          }
        }
      })

      if (
        response.success &&
        response.data &&
        response.data.items?.length > 0
      ) {
        const record = response.data.items[0]
        const aiAnalysis = record.fields["AI分析"]

        if (aiAnalysis) {
          // 处理飞书多维表格字段可能返回数组的情况
          let reportText = ""
          if (Array.isArray(aiAnalysis)) {
            // 如果是数组，提取所有文本内容
            reportText = aiAnalysis[0].text
          } else if (typeof aiAnalysis === "string") {
            reportText = aiAnalysis
          }

          setReportData(reportText)
          setReportError("")
        } else {
          setReportError("报告生成中，请稍后查询")
        }
      } else {
        setReportError("未找到相关记录，请稍后查询")
      }
    } catch (error) {
      console.error("查询报告失败:", error)
      setReportError("查询报告失败，请重试")
    } finally {
      setReportLoading(false)
    }
  }

  return (
    <div className={cn("px-4 py-6", className)} {...props}>
      <h1 className="mb-8 bg-gradient-to-r from-blue-400 via-purple-500 to-cyan-400 bg-clip-text text-center text-xl font-bold text-transparent">
        AI提取文案，深度分析价值
      </h1>

      {/* 内容区域 */}
      <div className="space-y-8">
        {/* 第一步：提取文案 */}
        {step >= 1 && (
          <>
            <div className="flex items-center space-x-4">
              {/* 步骤1指示器 */}
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-base font-bold ${
                  step >= 1
                    ? "bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg"
                    : "bg-gray-200 text-gray-500"
                }`}>
                1
              </div>

              <h2 className="text-base font-semibold text-gray-800">
                第一步：进入抖音，点开视频详情页
              </h2>
            </div>

            <div className="ml-4 space-y-4 border-l-2 border-dashed border-gray-300 pl-8">
              {/* 收费提示 */}
              <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-2">
                <div className="flex items-center">
                  <span className="text-sm text-yellow-600">💡</span>
                  <span className="ml-2 text-sm font-medium text-yellow-800">
                    按时长收费，每分钟10积分
                  </span>
                </div>
              </div>

              <Button
                type="submit"
                className="h-12 w-full transform border-0 bg-gradient-to-r from-blue-500 to-purple-600 text-lg font-semibold shadow-lg transition-all duration-300 hover:scale-105 hover:from-blue-600 hover:to-purple-700 hover:shadow-xl"
                onClick={extractContent}
                disabled={loading}>
                {loading ? "提取中..." : "提取视频文案"}
              </Button>

              {/* 确认扣费弹窗 */}
              {showConfirm && csData && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-6">
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-800">
                      确认提取信息
                    </h3>
                    <div className="space-y-3 text-gray-700">
                      <p>
                        <strong>视频标题:</strong> {csData.title}
                      </p>
                      <p>
                        <strong>视频时长:</strong>{" "}
                        {formatDuration(csData.audioDuration)}
                      </p>
                      <p>
                        <strong>需要积分:</strong>{" "}
                        {calculatePoints(csData.audioDuration)}积分
                      </p>
                    </div>
                    <div className="flex gap-3 pt-2">
                      <Button
                        onClick={confirmExtraction}
                        className="h-10 flex-1 border-0 bg-gradient-to-r from-blue-500 to-purple-600 shadow-lg hover:from-blue-600 hover:to-purple-700"
                        disabled={loading}>
                        确认提取
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setShowConfirm(false)}
                        className="h-10 flex-1 border-gray-300 text-gray-700 hover:bg-gray-50"
                        disabled={loading}>
                        取消
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* 显示提取的文案 */}
              {transcript && (
                <div className="space-y-3">
                  <label className="text-lg font-semibold text-gray-800">
                    提取的文案:
                  </label>
                  <div className="whitespace-pre-wrap rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700">
                    {transcript}
                  </div>
                </div>
              )}

              {/* 错误信息显示 */}
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}
            </div>
          </>
        )}

        {/* 第二步：分析文案 */}
        <>
          <div className="flex items-center space-x-4">
            {/* 步骤2指示器 */}
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-base font-bold ${
                step >= 2
                  ? "bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg"
                  : "bg-gray-200 text-gray-500"
              }`}>
              2
            </div>

            <h2 className="text-base font-semibold text-gray-800">
              第二步：深度分析文案，挖掘内容价值
            </h2>
          </div>

          <div className="ml-4 space-y-4 border-l-2 border-dashed border-gray-300 pl-8">
            <Button
              onClick={queryReport}
              className="h-10 w-full border-0 bg-gradient-to-r from-gray-500 to-gray-600 shadow-lg hover:from-gray-600 hover:to-gray-700"
              disabled={step < 2 || reportLoading}>
              {reportLoading ? "查询中..." : "获取报告"}
            </Button>

            {/* 报告查询专用错误信息显示 */}
            {reportError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                <p className="text-sm text-red-700">{reportError}</p>
              </div>
            )}

            {/* 显示AI分析报告 */}
            {reportData && (
              <div className="space-y-3">
                <label className="text-lg font-semibold text-gray-800">
                  AI分析报告:
                </label>
                <div className="prose prose-sm max-w-none rounded-lg border border-green-200 bg-green-50 p-4">
                  <Markdown
                    options={{
                      overrides: {
                        h3: {
                          component: "h3",
                          props: {
                            className:
                              "text-lg font-semibold text-gray-800 mt-4 mb-2"
                          }
                        },
                        p: {
                          component: "p",
                          props: {
                            className:
                              "text-sm text-gray-700 mb-2 leading-relaxed"
                          }
                        },
                        ul: {
                          component: "ul",
                          props: {
                            className:
                              "list-disc list-inside text-sm text-gray-700 mb-2 space-y-1"
                          }
                        },
                        li: {
                          component: "li",
                          props: {
                            className: "text-sm text-gray-700"
                          }
                        },
                        strong: {
                          component: "strong",
                          props: {
                            className: "font-semibold text-gray-800"
                          }
                        }
                      }
                    }}>
                    {reportData}
                  </Markdown>
                </div>
              </div>
            )}
          </div>
        </>
      </div>
    </div>
  )
}

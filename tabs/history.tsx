import LoadingPage from "@/components/loading"
import {
  ChevronRight,
  Clock,
  FileText,
  History,
  Package,
  User
} from "lucide-react"
import Markdown from "markdown-to-jsx"
import { useEffect, useState } from "react"

import { Storage } from "@plasmohq/storage"

import "globals.css"

interface UserSession {
  phone: string
  userId: string
  userName: string
  balance: number
}

interface ProductItem {
  id: string
  product_name: string
  product_url: string
  image_caption: string
  report: string
  createdAt: string
  status?: "completed" | "processing" | "pending"
}

function HistoryPage() {
  const [userSession, setUserSession] = useState<UserSession | null>(null)
  const [productItems, setProductItems] = useState<ProductItem[]>([])
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(
    null
  )
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string>("")

  const storage = new Storage()

  useEffect(() => {
    const loadData = async () => {
      try {
        // 加载用户会话
        const session = (await storage.get("userSession")) as UserSession | null
        if (session) {
          setUserSession(session)

          // 从API获取商品历史记录
          try {
            const response = await fetch(
              "https://eye.ultimateai.vip/api/wei-list",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json"
                },
                body: JSON.stringify({
                  userId: session.userId
                })
              }
            )

            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`)
            }

            const result = await response.json()

            if (result.data && Array.isArray(result.data)) {
              // 为每个商品添加状态信息
              const processedData = result.data.map((item: ProductItem) => ({
                ...item,
                status:
                  item.report && item.report.trim() ? "completed" : "processing"
              }))

              setProductItems(processedData)

              // 默认选择第一个已完成的商品
              const firstCompleted = processedData.find(
                (p: ProductItem) => p.status === "completed"
              )
              if (firstCompleted) {
                setSelectedProduct(firstCompleted)
              }
            } else {
              setProductItems([])
            }
          } catch (apiError) {
            console.error("获取商品数据失败:", apiError)
            setError("无法加载商品数据，请检查网络连接")
            setProductItems([])
          }
        } else {
          setError("请先登录")
        }
      } catch (error) {
        console.error("加载数据失败:", error)
        setError("加载数据失败")
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [])

  const getStatusInfo = (status: string) => {
    switch (status) {
      case "completed":
        return {
          text: "已完成",
          color: "text-green-600",
          bgColor: "bg-green-50"
        }
      case "processing":
        return {
          text: "处理中",
          color: "text-yellow-600",
          bgColor: "bg-yellow-50"
        }
      case "pending":
        return { text: "等待中", color: "text-gray-600", bgColor: "bg-gray-50" }
      default:
        return { text: "未知", color: "text-gray-600", bgColor: "bg-gray-50" }
    }
  }

  if (isLoading) {
    return <LoadingPage />
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
            <History className="h-8 w-8 text-red-500" />
          </div>
          <h3 className="mb-2 text-lg font-medium text-gray-900">加载失败</h3>
          <p className="text-sm text-gray-600">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex h-full">
        {/* 左侧商品列表 */}
        <div className="flex h-[100vh] w-96 flex-col border-r border-gray-200 bg-white">
          {/* 页面标题 */}
          <div className="border-b border-gray-200 px-6 py-4">
            <div className="flex items-center gap-3">
              <History className="h-7 w-7 text-blue-600" />
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  检测历史记录
                </h1>
                <p className="text-sm text-gray-600">
                  查看您的商品检测记录和报告
                </p>
              </div>
            </div>
          </div>

          {/* 统计信息 */}
          <div className="border-b border-gray-100 p-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="text-center">
                <div className="text-lg font-bold text-blue-600">
                  {
                    productItems.filter((item) => item.status === "completed")
                      .length
                  }
                </div>
                <div className="text-xs text-gray-600">已完成</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-yellow-600">
                  {
                    productItems.filter((item) => item.status === "processing")
                      .length
                  }
                </div>
                <div className="text-xs text-gray-600">处理中</div>
              </div>
            </div>
          </div>

          {/* 商品列表 */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-4">
              <h3 className="mb-3 text-sm font-medium text-gray-900">
                商品列表
              </h3>
              {productItems.length === 0 ? (
                <div className="py-8 text-center">
                  <Package className="mx-auto mb-4 h-12 w-12 text-gray-400" />
                  <p className="text-sm text-gray-500">暂无检测记录</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {productItems.map((item) => {
                    const statusInfo = getStatusInfo(
                      item.status || "processing"
                    )
                    const isSelected = selectedProduct?.id === item.id

                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedProduct(item)}
                        className={`cursor-pointer rounded-lg border p-4 transition-all duration-200 ${
                          isSelected
                            ? "border-blue-200 bg-blue-50 shadow-sm"
                            : "border-gray-200 bg-gray-50 hover:border-gray-300 hover:bg-gray-100"
                        }`}>
                        <div className="flex items-start gap-3">
                          <div className="mt-1 flex-shrink-0">
                            <Package
                              className={`h-4 w-4 ${isSelected ? "text-blue-500" : "text-gray-400"}`}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between">
                              <h4
                                className={`line-clamp-2 text-sm font-medium leading-5 ${
                                  isSelected ? "text-blue-900" : "text-gray-900"
                                }`}>
                                {item.product_name}
                              </h4>
                              <ChevronRight
                                className={`ml-2 h-4 w-4 flex-shrink-0 ${
                                  isSelected ? "text-blue-500" : "text-gray-400"
                                }`}
                              />
                            </div>
                            <p className="mt-1 line-clamp-1 text-xs text-gray-500">
                              {item.image_caption || "查看详情"}
                            </p>
                            <div className="mt-2 flex items-center justify-between">
                              <span
                                className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${statusInfo.bgColor} ${statusInfo.color}`}>
                                {statusInfo.text}
                              </span>
                              <span className="text-xs text-gray-500">
                                {item.createdAt}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 右侧报告区域 */}
        <div className="h-[100vh] flex-1 bg-gray-50 pb-6">
          <div className="flex h-full justify-center overflow-y-auto">
            {selectedProduct ? (
              <div className="w-2/3 max-w-4xl pt-6">
                {selectedProduct.status === "completed" &&
                selectedProduct.report ? (
                  <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
                    <div className="border-b border-gray-100 p-6">
                      <div className="flex items-center gap-3">
                        <FileText className="h-6 w-6 text-blue-600" />
                        <div>
                          <h2 className="text-xl font-semibold text-gray-900">
                            检测报告
                          </h2>
                          <p className="text-sm text-gray-600">
                            <a
                              href={selectedProduct.product_url}
                              target="_blank"
                              className="text-blue-600 hover:underline">
                              {selectedProduct.product_name}
                            </a>
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="p-6 pt-0">
                      <div className="markdown-content prose prose-sm max-w-none">
                        <Markdown options={{ forceBlock: true }}>
                          {selectedProduct.report}
                        </Markdown>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-full items-center justify-center">
                    <div className="py-12 text-center">
                      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-yellow-100">
                        <Clock className="h-8 w-8 text-yellow-600" />
                      </div>
                      <h3 className="mb-2 text-lg font-medium text-gray-900">
                        {selectedProduct.status === "processing"
                          ? "报告生成中"
                          : "等待处理"}
                      </h3>
                      <p className="mx-auto max-w-sm text-sm text-gray-600">
                        {selectedProduct.status === "processing"
                          ? "正在分析商品信息，预计1-3分钟完成"
                          : "商品检测请求已提交，等待系统处理"}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full w-1/2 max-w-4xl overflow-y-auto p-6">
                <div className="flex min-h-full items-center justify-center">
                  <div className="py-12 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
                      <Package className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="mb-2 text-lg font-medium text-gray-900">
                      选择商品查看报告
                    </h3>
                    <p className="text-sm text-gray-600">
                      从左侧列表中选择一个商品以查看详细的检测报告
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default HistoryPage

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import React, { useState } from "react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "./ui/card"

interface OnboardingGuideProps {
  isVisible: boolean
  onComplete: () => void
  onNavigate: (interfaceType: string, page: string) => void
}

const platforms = [
  {
    id: "taobao",
    name: "淘宝/天猫",
    icon: "🛒",
    description: "打开淘宝或天猫商品详情页",
    url: "https://www.taobao.com"
  },
  {
    id: "jd",
    name: "京东",
    icon: "🛍️",
    description: "打开京东商品详情页",
    url: "https://www.jd.com"
  },
  {
    id: "douyin",
    name: "抖音",
    icon: "📱",
    description: "打开抖音商品详情页",
    url: "https://www.douyin.com"
  }
]

const steps = [
  {
    id: 1,
    title: "选择平台",
    description: "选择你要检测的平台"
  },
  {
    id: 2,
    title: "进入详情页",
    description: "在选定的平台中找到商品详情页"
  },
  {
    id: 3,
    title: "开始检测",
    description: "点击违规检测按钮开始分析"
  }
]

export const OnboardingGuide: React.FC<OnboardingGuideProps> = ({
  isVisible,
  onComplete,
  onNavigate
}) => {
  const [currentStep, setCurrentStep] = useState(1)
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null)
  const [showCompletionCard, setShowCompletionCard] = useState(false)

  if (!isVisible) return null

  const handlePlatformSelect = (platformId: string) => {
    setSelectedPlatform(platformId)

    // 所有平台都进入第二步，淘宝和京东同时打开网站
    if (platformId === "taobao" || platformId === "jd") {
      const platform = platforms.find((p) => p.id === platformId)
      if (platform) {
        handleOpenPlatform(platform.url)
      }
    }
    setCurrentStep(2)
  }

  const handleOpenPlatform = (url: string) => {
    if (typeof chrome !== "undefined" && chrome.tabs) {
      chrome.tabs.create({ url })
    }
  }

  const getCurrentStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <div className="text-center">
              <h3 className="mb-2 text-lg font-semibold text-gray-800">
                欢迎使用极效火眼！ 🎉
              </h3>
              <p className="mb-6 text-gray-600">请选择你要进行违规检测的平台</p>
            </div>
            <div className="grid grid-cols-1 gap-4">
              {platforms.map((platform) => (
                <Card
                  key={platform.id}
                  className={`cursor-pointer border-2 transition-shadow ${
                    platform.id === "taobao" || platform.id === "jd"
                      ? "border-green-300 bg-green-50"
                      : "hover:border-blue-300 hover:shadow-md"
                  }`}
                  onClick={() => handlePlatformSelect(platform.id)}>
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{platform.icon}</span>
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-800">
                          {platform.name}
                        </h4>
                        <p className="text-sm text-gray-600">
                          {platform.description}
                        </p>
                      </div>
                      <div
                        className={`${
                          platform.id === "taobao" || platform.id === "jd"
                            ? "text-green-500"
                            : "text-blue-500"
                        }`}>
                        {platform.id === "taobao" || platform.id === "jd"
                          ? "🌐"
                          : "→"}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )

      case 2:
        const platform = platforms.find((p) => p.id === selectedPlatform)
        return (
          <div className="space-y-4">
            <div className="text-center">
              <h3 className="mb-2 text-lg font-semibold text-gray-800">
                第二步：进入商品详情页
              </h3>
              <p className="mb-4 text-gray-600">
                你选择了 <Badge variant="secondary">{platform?.name}</Badge>
              </p>
            </div>

            {/* 淘宝京东的操作说明 */}
            {(platform?.id === "taobao" || platform?.id === "jd") && (
              <Card className="border-green-200 bg-green-50">
                <CardContent className="p-4">
                  <div className="mb-4 flex items-center space-x-3">
                    <span className="text-2xl">{platform?.icon}</span>
                    <div>
                      <h4 className="font-semibold text-gray-800">
                        {platform?.name}
                      </h4>
                      <p className="text-sm text-gray-600">
                        网站已在新标签页打开
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-green-700">
                    请打开你要检测的商品详情页
                  </p>
                </CardContent>
              </Card>
            )}

            {/* 抖音的操作说明 */}
            {platform?.id === "douyin" && (
              <>
                <Card className="border-blue-200 bg-blue-50">
                  <CardContent className="p-4">
                    <div className="mb-4 flex items-center space-x-3">
                      <span className="text-2xl">{platform?.icon}</span>
                      <div>
                        <h4 className="font-semibold text-gray-800">
                          {platform?.name}
                        </h4>
                        <p className="text-sm text-gray-600">
                          在抖音APP中打开商品详情页
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="border-yellow-200 bg-yellow-50">
                  <CardContent className="p-4">
                    <h4 className="mb-3 font-semibold text-yellow-800">
                      操作步骤：
                    </h4>
                    <ol className="space-y-2 text-sm text-yellow-700">
                      <li>1. 打开抖音商品详情页</li>
                      <li>2. 点击右上角分享按钮</li>
                      <li>3. 选择"复制链接"</li>
                      <li>4. 在浏览器中打开复制的链接</li>
                    </ol>
                  </CardContent>
                </Card>
              </>
            )}

            <div className="space-y-3 text-center">
              <div className="flex justify-center space-x-2">
                <Button variant="outline" onClick={() => setCurrentStep(1)}>
                  上一步
                </Button>
                <Button onClick={() => setCurrentStep(3)}>下一步</Button>
              </div>
            </div>
          </div>
        )

      case 3:
        return null
      default:
        return null
    }
  }

  if (currentStep === 3) {
    return (
      <>
        {showCompletionCard ? (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black bg-opacity-50">
            <div className="flex w-[230px] flex-col items-center rounded-lg bg-white p-4 shadow-lg">
              <p className="mb-6 text-center text-base">点击「开始检测」开始</p>
              <Button onClick={onComplete} className="">
                完成引导
              </Button>
            </div>
          </div>
        ) : (
          <div
            className="fixed left-[15px] top-[85px] z-[60] cursor-pointer"
            style={{
              width: "100px",
              height: "100px"
            }}
            onClick={() => {
              onNavigate("wei", "detail")
              setShowCompletionCard(true)
            }}>
            <div className="relative h-full w-full">
              {/* 红框边框 */}
              <div className="absolute inset-0 animate-pulse rounded-lg border-4 border-red-500 bg-red-100 bg-opacity-20"></div>

              {/* 提示文字 */}
              <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 animate-bounce whitespace-nowrap rounded bg-red-500 px-3 py-2 text-sm text-white">
                ↑ 点击这里开始违规检测
              </div>
            </div>
          </div>
        )}
      </>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <Card className="max-h-[90vh] w-full max-w-md overflow-y-auto">
        <CardHeader className="pb-4 text-center">
          <CardTitle className="text-xl">新手引导</CardTitle>
          <CardDescription>跟随引导完成首次违规检测</CardDescription>
        </CardHeader>

        {/* 步骤指示器 */}
        <div className="px-6 pb-4">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex flex-col items-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ${
                    step.id <= currentStep
                      ? "bg-blue-600 text-white"
                      : "bg-gray-200 text-gray-600"
                  }`}>
                  {step.id < currentStep ? "✓" : step.id}
                </div>
                <span className="mt-1 max-w-16 text-center text-xs text-gray-500">
                  {step.title}
                </span>
                {index < steps.length - 1 && (
                  <div
                    className={`mt-2 h-0.5 w-12 ${
                      step.id < currentStep ? "bg-blue-600" : "bg-gray-200"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        <CardContent className="px-6 pb-6">
          {getCurrentStepContent()}
        </CardContent>
      </Card>
    </div>
  )
}

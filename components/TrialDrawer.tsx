import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger
} from "@/components/ui/drawer"
import { Check, Hexagon } from "lucide-react"
import React from "react"

interface TrialDrawerProps {
  children: React.ReactNode
}

export function TrialDrawer({ children }: TrialDrawerProps) {
  const handleStartTrial = () => {
    // 打开充值页面
    chrome.tabs.create({
      url: "https://eye.ultimateai.vip/recharge"
    })
  }

  const handleViewAllPlans = () => {
    // 打开套餐页面
    chrome.tabs.create({
      url: "https://eye.ultimateai.vip/recharge"
    })
  }

  return (
    <Drawer>
      <DrawerTrigger asChild>{children}</DrawerTrigger>
      <DrawerContent className="border-0 bg-gradient-to-b from-gray-900 to-gray-800 text-white">
        <div className="w-full">
          <DrawerHeader className="">
            {/* 图标和标题 */}
            <div className="mb-4 flex items-center">
              <div className="flex items-center space-x-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-r from-purple-500 to-blue-500">
                  <Hexagon className="h-6 w-6 text-white" />
                </div>
                <div className="text-left">
                  <DrawerTitle className="text-2xl font-bold text-white">
                    免费试用
                  </DrawerTitle>
                  <DrawerDescription className="mt-1 text-gray-300">
                    立即充值以解锁{" "}
                    <span className="font-semibold text-purple-400">
                      更多积分
                    </span>
                  </DrawerDescription>
                </div>
              </div>
            </div>

            {/* 功能说明区域 */}
            <div className="mb-6 text-left">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center space-x-2">
                  <Check className="h-4 w-4 text-green-400" />
                  <span className="text-sm text-white">查看完整报告</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Check className="h-4 w-4 text-green-400" />
                  <span className="text-sm text-white">专属检测通道</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Check className="h-4 w-4 text-green-400" />
                  <span className="text-sm text-white">专业法规咨询</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Check className="h-4 w-4 text-green-400" />
                  <span className="text-sm text-white">全面的检测次数</span>
                </div>
              </div>
            </div>

            {/* 分割线 */}
            <div className="my-4 border-t border-gray-600"></div>

            {/* 今日应付金额 */}
            <div className="mb-6 text-left">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-white">单次检测</p>
                  <p className="text-xs text-gray-400">限时优惠</p>
                </div>
                <span className="text-2xl font-bold text-yellow-400">
                  ￥4.99
                </span>
              </div>
            </div>
          </DrawerHeader>

          <DrawerFooter className="space-y-3">
            <Button
              onClick={handleStartTrial}
              className="w-full rounded-lg bg-gradient-to-r from-purple-500 to-blue-500 py-3 font-bold text-white hover:from-purple-600 hover:to-blue-600">
              立即购买套餐
            </Button>
            <button
              onClick={handleViewAllPlans}
              className="text-sm text-purple-400 underline hover:text-purple-300">
              查看所有套餐
            </button>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

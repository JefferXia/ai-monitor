import { TrialDrawer } from "@/components/TrialDrawer"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from "@/components/ui/popover"
import { pointService, type UserSession } from "@/lib/point-service"
import { getFirstLetterAndUpperCase, maskPhoneNumber } from "@/lib/utils"
import { Activity, ChevronRight, User, UserRound, Wallet } from "lucide-react"
import React, { useEffect, useState } from "react"

import { sendToBackground } from "@plasmohq/messaging"
import { Storage } from "@plasmohq/storage"

interface HeaderProps {
  title: string
  onBack?: () => void
}

interface UserDetails {
  name?: string
  phone?: string
  avatar?: string
  balance?: number
  grade?: string
  weiTotal?: string
}

const Header: React.FC<HeaderProps> = ({ title, onBack }) => {
  const [userSession, setUserSession] = useState<UserSession | null>(null)
  const [userDetails, setUserDetails] = useState<UserDetails | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const storage = new Storage()

  const loadUserData = async () => {
    try {
      const session = (await storage.get("userSession")) as UserSession | null
      if (session) {
        setUserSession(session)

        // 获取用户详细信息
        setIsLoading(true)
        try {
          const response = await sendToBackground({
            name: "user-details",
            body: {
              user_id: session.userId
            }
          })

          if (response.success && response.data) {
            setUserDetails(response.data.data)

            // 同步更新storage中的userSession
            const updatedSession = {
              ...session,
              grade: response.data.data.grade || session.grade,
              balance: response.data.data.balance || session.balance
            }
            await storage.set("userSession", updatedSession)
          }
        } catch (error) {
          console.error("获取用户详细信息失败:", error)
        } finally {
          setIsLoading(false)
        }
      }
    } catch (error) {
      console.error("加载用户会话失败:", error)
    }
  }

  useEffect(() => {
    loadUserData()
  }, [])

  const handleAccountClick = () => {
    chrome.tabs.create({
      url: "https://eye.ultimateai.vip/profile/account"
    })
  }

  const handleHistoryClick = () => {
    chrome.tabs.create({
      url: "https://eye.ultimateai.vip/history"
    })
  }

  const handleRechargeClick = () => {
    chrome.tabs.create({
      url: "https://eye.ultimateai.vip/recharge"
    })
  }

  return (
    <div className="sticky top-0 z-40 flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-2">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="flex cursor-pointer items-center text-base text-gray-500 hover:text-gray-700"
          aria-label="Back to home">
          ← 返回
        </button>
      )}

      <h2 className="text-lg font-bold text-gray-800">{title}</h2>

      <div className="flex items-center">
        {(userSession?.grade === "V0" || userDetails?.grade === "V0") && (
          <TrialDrawer>
            <Button className="flex h-7 rounded-lg bg-gradient-to-r from-purple-500 to-blue-500 px-2 text-xs font-bold text-white shadow-sm">
              免费试用
            </Button>
          </TrialDrawer>
        )}
        <Popover
          onOpenChange={(open) => {
            if (open) {
              loadUserData()
            }
          }}>
          <PopoverTrigger asChild>
            <Button variant="ghost">
              <UserRound size={32} />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80" align="end">
            <div className="space-y-4">
              {userSession ? (
                <>
                  {/* 用户信息区域 */}
                  <div
                    className="flex cursor-pointer items-center space-x-3 hover:bg-gray-100"
                    onClick={handleAccountClick}>
                    {userDetails?.avatar ? (
                      <img
                        src={userDetails.avatar}
                        alt={userDetails.name || userSession?.userName}
                        className="h-12 w-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-purple-400 to-blue-500 text-lg font-medium text-white">
                        {getFirstLetterAndUpperCase(
                          userDetails?.name || userSession?.userName
                        )}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-gray-900">
                        {userDetails?.name || userSession?.userName}
                      </h3>
                      <p className="truncate text-xs text-gray-500">
                        {maskPhoneNumber(
                          userDetails?.phone || userSession?.phone
                        )}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </div>

                  {/* 余额信息 */}
                  <div className="flex items-center justify-between rounded-lg bg-gray-50 p-3">
                    <div className="flex items-center space-x-2">
                      <Wallet className="h-4 w-4 text-gray-500" />
                      <span className="text-sm text-gray-600">当前余额</span>
                    </div>
                    <span className="text-lg font-semibold text-green-600">
                      {isLoading
                        ? "..."
                        : userDetails?.balance ?? userSession?.balance}{" "}
                      积分
                    </span>
                  </div>

                  {/* 生成报告数量 */}
                  <div
                    className="flex cursor-pointer items-center justify-between rounded-lg bg-purple-50 p-3"
                    onClick={handleHistoryClick}>
                    <div className="flex items-center space-x-2">
                      <Activity className="h-4 w-4 text-purple-500" />
                      <span className="text-sm text-gray-600">生成报告</span>
                    </div>
                    <span className="text-lg font-semibold text-purple-600">
                      {isLoading ? "..." : userDetails?.weiTotal || "0"}
                    </span>
                  </div>

                  {/* 操作按钮 */}
                  <div className="space-y-2">
                    <Button onClick={handleRechargeClick} className="w-full">
                      充值
                    </Button>
                  </div>
                </>
              ) : (
                <div className="py-4 text-center">
                  <User className="mx-auto mb-2 h-8 w-8 text-gray-400" />
                  <p className="text-sm text-gray-500">请先登录</p>
                </div>
              )}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  )
}
export default Header

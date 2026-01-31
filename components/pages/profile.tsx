import Header from "@/components/Header"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { maskPhoneNumber } from "@/lib/utils"
import { Activity, Check, Copy, User, Users } from "lucide-react"
import React, { useEffect, useState } from "react"

import { sendToBackground } from "@plasmohq/messaging"

interface ProfilePageProps {
  userSession?: {
    userId?: string | number
    userName?: string
    phone?: string
    balance?: number
  } | null
  onNavigate: (page: string) => void
}

interface UserDetails {
  name: string
  phone: string
  balance: number
  weiTotal: string
}

interface InviteStat {
  inviteCode: string | null
  inviteCount: number
  canInvite: boolean
}

export default function ProfilePage({
  userSession,
  onNavigate
}: ProfilePageProps) {
  const [userDetails, setUserDetails] = useState<UserDetails | null>(null)
  const [inviteStat, setInviteStat] = useState<InviteStat | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [copied, setCopied] = useState(false)
  const [copyMessage, setCopyMessage] = useState("")

  // 获取用户详情
  const fetchUserDetails = async () => {
    if (!userSession?.userId) {
      setError("用户ID不存在")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      const response = await sendToBackground({
        name: "user-details",
        body: {
          user_id: userSession.userId
        }
      })

      if (response.success && response.data) {
        setUserDetails(response.data.data)
        setInviteStat(response.data.stats)
      } else {
        setError(response.error || "获取用户详情失败")
      }
    } catch (error) {
      console.error("获取用户详情失败:", error)
      setError("获取用户详情时发生错误")
    } finally {
      setIsLoading(false)
    }
  }

  // 组件挂载时获取用户详情
  useEffect(() => {
    fetchUserDetails()
  }, [userSession?.userId])

  const openLink = (url: string) => {
    if (typeof chrome !== "undefined" && chrome?.tabs?.create) {
      chrome.tabs.create({ url })
    } else if (typeof window !== "undefined") {
      window.open(url, "_blank")
    }
  }

  const copyToClipboard = async () => {
    if (!inviteStat?.inviteCode) return

    try {
      await navigator.clipboard.writeText(inviteStat.inviteCode)
      setCopied(true)
      setCopyMessage("邀请码已复制到剪贴板")

      setTimeout(() => {
        setCopied(false)
        setCopyMessage("")
      }, 2000)
    } catch (error) {
      setCopyMessage("复制失败，请手动复制")
      setTimeout(() => {
        setCopyMessage("")
      }, 2000)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="我的账户" />
      <div className="space-y-6 p-7">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="text-red-600">{error}</p>
            <button
              onClick={fetchUserDetails}
              className="mt-2 text-sm text-red-500 underline hover:text-red-700">
              重试
            </button>
          </div>
        )}

        <div className="rounded-lg bg-white p-6 shadow-sm">
          {isLoading ? (
            <div className="flex items-center gap-4">
              <Skeleton className="h-12 w-12 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-[180px]" />
                <Skeleton className="h-4 w-[130px]" />
                <Skeleton className="h-4 w-[80px]" />
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                <User className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  {userDetails?.name || userSession?.userName}
                </h2>
                <p className="text-sm text-gray-500">
                  {maskPhoneNumber(userDetails?.phone || userSession?.phone)}
                </p>
                <p className="text-sm text-green-600">
                  余额: {userDetails?.balance || 0} 积分
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-lg bg-white p-6 shadow-sm">
          {isLoading ? (
            <div className="flex items-center gap-3">
              <Skeleton className="h-12 w-12 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-5 w-[100px]" />
                <Skeleton className="h-8 w-[60px]" />
              </div>
            </div>
          ) : (
            <div
              className="flex cursor-pointer items-center gap-3"
              onClick={() => {
                try {
                  chrome.tabs.create({
                    url: "./tabs/history.html"
                  })
                } catch (e) {
                  console.error("Failed to open history tab:", e)
                }
              }}>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-purple-100">
                <Activity className="h-6 w-6 text-purple-500" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  生成报告
                </h3>
                <p className="text-2xl font-bold text-purple-600">
                  {userDetails?.weiTotal || "0"}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              onNavigate?.("recharge")
            }}
            className="inline-flex items-center justify-center rounded-md bg-green-600 px-4 py-2 text-white hover:bg-green-700">
            充值
          </button>
          <button
            type="button"
            onClick={() => openLink("./tabs/account.html")}
            className="inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
            查看账户明细
          </button>
        </div>

        {/* 邀请码模块 */}
        {!isLoading && inviteStat && (
          <div className="rounded-lg bg-white p-6 shadow-sm">
            {!inviteStat.canInvite ? (
              <div className="rounded-lg border bg-gray-50 p-4">
                <p className="text-center text-gray-500">邀请码生成中...</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* 邀请码显示 */}
                <div className="flex items-center space-x-3">
                  <div className="flex-1">
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      我的邀请码
                    </label>
                    <div className="flex items-center space-x-2">
                      <div className="flex-1 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 font-mono text-lg tracking-wider">
                        {inviteStat.inviteCode}
                      </div>
                      <Button
                        variant="outline"
                        onClick={copyToClipboard}
                        className="">
                        {copied ? (
                          <>
                            <Check className="h-4 w-4" />
                            <span>已复制</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4" />
                            <span>复制</span>
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>

                {/* 邀请统计 */}
                <div className="flex items-center space-x-4 rounded-lg bg-blue-50 p-4">
                  <div className="flex items-center space-x-2">
                    <Users className="h-5 w-5 text-blue-600" />
                    <span className="text-sm text-gray-600">已邀请</span>
                  </div>
                  <div className="text-2xl font-bold text-blue-600">
                    {inviteStat.inviteCount}
                  </div>
                  <span className="text-sm text-gray-500">人</span>
                </div>

                {/* 邀请说明 */}
                <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
                  <p>• 分享您的邀请码给朋友</p>
                  <p>• 邀请码在扫码登录前输入即可</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

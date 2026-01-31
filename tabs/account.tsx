import LoadingPage from "@/components/loading"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table"
import { getFirstLetterAndUpperCase, maskPhoneNumber } from "@/lib/utils"
import { CalendarDays, Wrench } from "lucide-react"
import { useEffect, useState } from "react"

import { Storage } from "@plasmohq/storage"

import "globals.css"

interface UserSession {
  phone: string
  userId: string
  userName: string
  balance: number
}

export interface AccountData {
  name?: string
  phone?: string
  avatar?: string
  balance: number
  createdAt: string
}
export interface PointItem {
  type: string
  amount: string | number
  reason: string
  createdAt: string
}

const typeMap: any = {
  SYSTEM: "系统发放",
  CONSUME: "消耗积分",
  RECHARGE: "充值"
}

function AccountPage() {
  const [userSession, setUserSession] = useState<UserSession | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string>("")
  const [accountInfo, setAccountInfo] = useState<AccountData | null>(null)
  const [list, setList] = useState<PointItem[]>([])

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
              "https://eye.ultimateai.vip/api/my/account-detail",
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

            if (result.data) {
              const { userData, pointData } = result.data
              userData && setAccountInfo(userData)
              setList(pointData)
            }
          } catch (apiError) {
            console.error("获取商品数据失败:", apiError)
            setError("无法加载商品数据，请检查网络连接")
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

  if (isLoading) {
    return <LoadingPage />
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
            <Wrench className="h-8 w-8 text-red-500" />
          </div>
          <h3 className="mb-2 text-lg font-medium text-gray-900">加载失败</h3>
          <p className="text-sm text-gray-600">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-10">
      <div className="rounded-lg bg-muted p-5">
        <div className="flex items-center justify-between">
          <div className="flex">
            {accountInfo.avatar ? (
              <img
                src={accountInfo.avatar}
                alt={accountInfo.name}
                className="mr-4 h-12 w-12 rounded-full object-cover"
              />
            ) : (
              <span className="mr-4 flex h-12 w-12 items-center justify-center rounded-full bg-[linear-gradient(225deg,_rgb(255,_58,_212)_0%,_rgb(151,_107,_255)_33%,_rgb(67,_102,_255)_66%,_rgb(89,_187,_252)_100%)] text-xl font-medium text-white">
                {getFirstLetterAndUpperCase(accountInfo.name)}
              </span>
            )}
            <div className="space-y-1">
              <h4 className="text-sm font-semibold">{accountInfo.name}</h4>
              {accountInfo.phone && (
                <p className="text-sm text-muted-foreground">
                  {maskPhoneNumber(userSession?.phone)}
                </p>
              )}
              <div className="flex items-center pt-1">
                <CalendarDays className="mr-2 h-4 w-4 opacity-70" />{" "}
                <span className="text-xs text-muted-foreground">
                  {accountInfo?.createdAt}加入
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="border-tbborder mt-5 flex items-center border-t pt-5 text-sm">
          <span className="text-muted-foreground">账户余额：</span>
          <span className="mr-1 text-4xl font-semibold">
            {accountInfo?.balance}
          </span>
          <span className="mr-2 text-muted-foreground">积分</span>
        </div>
      </div>

      <div className="mt-7">
        <h2 className="mb-3 text-xl font-bold">积分收支明细</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>类型</TableHead>
              <TableHead>积分变动数量</TableHead>
              <TableHead>积分变动原因</TableHead>
              <TableHead className="text-left">时间</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list?.map((item, index) => (
              <TableRow key={index}>
                <TableCell className="font-medium">
                  {typeMap[item.type] || "其他类型"}
                </TableCell>
                <TableCell>{item.amount}</TableCell>
                <TableCell>{item.reason}</TableCell>
                <TableCell>{item.createdAt}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

export default AccountPage

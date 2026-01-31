import dyIcon from "@/assets/dy.png"
import jdIcon from "@/assets/jd.png"
import taobaoIcon from "@/assets/taobao.png"
import tmallIcon from "@/assets/tmall.png"
import Header from "@/components/Header"
import { ChevronRight } from "lucide-react"

interface HomeNewProps {
  setCurrentPage: (page: string) => void
}

export default function HomeNew({ setCurrentPage }: HomeNewProps) {
  const platforms = [
    {
      id: "taobao",
      name: "淘宝",
      icon: (
        <div className="flex h-8 w-8 items-center justify-center rounded">
          <img src={taobaoIcon} alt="淘宝" className="h-8 w-8" />
        </div>
      ),
      onClick: () => {
        chrome.tabs.create({ url: "https://www.taobao.com" })
        setCurrentPage("detail")
      }
    },
    {
      id: "tmall",
      name: "天猫",
      icon: (
        <div className="flex h-8 w-8 items-center justify-center rounded">
          <img src={tmallIcon} alt="天猫" className="h-8 w-8" />
        </div>
      ),
      onClick: () => {
        chrome.tabs.create({ url: "https://www.tmall.com" })
        setCurrentPage("detail")
      }
    },
    {
      id: "jd",
      name: "京东",
      icon: (
        <div className="flex h-8 w-8 items-center justify-center rounded">
          <img src={jdIcon} alt="京东" className="h-8 w-8" />
        </div>
      ),
      onClick: () => {
        chrome.tabs.create({ url: "https://www.jd.com" })
        setCurrentPage("detail")
      }
    },
    {
      id: "douyin",
      name: "抖音",
      icon: (
        <div className="flex h-8 w-8 items-center justify-center rounded">
          <img src={dyIcon} alt="抖音" className="h-8 w-8" />
        </div>
      ),
      onClick: () => {
        chrome.tabs.create({ url: "https://www.douyin.com" })
        setCurrentPage("detail")
      }
    }
  ]

  return (
    <div className="flex flex-col">
      <Header title="违规检测" />
      <div className="p-4">
        <div className="rounded-lg bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-medium text-gray-800">
            目前支持的平台
          </h2>
          <div className="space-y-3">
            {platforms.map((platform) => (
              <div
                key={platform.id}
                onClick={platform.onClick}
                className="flex cursor-pointer items-center justify-between rounded-lg border border-gray-200 p-3 transition-colors hover:bg-gray-50">
                <div className="flex items-center space-x-3">
                  {platform.icon}
                  <span className="text-base text-gray-800">
                    {platform.name}
                  </span>
                </div>
                <ChevronRight className="h-4 w-4 text-gray-400" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

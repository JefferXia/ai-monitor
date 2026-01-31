import { useEffect, useState } from "react"

interface TabInfo {
  id: number
  title: string
  url: string
  favIconUrl: string
}

interface TabChangeMessage {
  type: 'TAB_CHANGED' | 'PAGE_LOADED'
  tabId: number
  tab: TabInfo
}

// 自定义 hook 用于监听标签页变化
export const useTabListener = () => {
  const [currentTab, setCurrentTab] = useState<TabInfo | null>(null)
  const [isTabLoading, setIsTabLoading] = useState(false)

  useEffect(() => {
    const handleMessage = (message: TabChangeMessage) => {
      if (message.type === 'TAB_CHANGED' || message.type === 'PAGE_LOADED') {
        console.log('收到标签页变化消息:', message)
        setCurrentTab(message.tab)
        
        if (message.type === 'PAGE_LOADED') {
          setIsTabLoading(false)
        } else {
          setIsTabLoading(true)
        }
      }
    }

    // 添加消息监听器
    chrome.runtime.onMessage.addListener(handleMessage)

    // 初始化时获取当前活动标签页
    const initCurrentTab = async () => {
      try {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
        if (tabs[0]) {
          setCurrentTab({
            id: tabs[0].id!,
            title: tabs[0].title || '',
            url: tabs[0].url || '',
            favIconUrl: tabs[0].favIconUrl || ''
          })
        }
      } catch (error) {
        console.error('获取当前标签页失败:', error)
      }
    }

    initCurrentTab()

    // 清理监听器
    return () => {
      chrome.runtime.onMessage.removeListener(handleMessage)
    }
  }, [])

  return { currentTab, isTabLoading }
}

import { useState, useEffect } from "react"
import { Storage } from "@plasmohq/storage"
import { Button } from "components/ui/button"

import "globals.css"

type TabType = 'general' | 'merchant' | 'violation'

interface UserSession {
  phone: string
  userId: string
  userName: string
  balance: number
}

function OptionsIndex() {
  const [data, setData] = useState("")
  const [apiKey, setApiKey] = useState("")
  const [savedMessage, setSavedMessage] = useState("")
  const [activeTab, setActiveTab] = useState<TabType>('general')
  const [userSession, setUserSession] = useState<UserSession | null>(null)
  
  // 商家配置状态
  const [merchantName, setMerchantName] = useState("")
  const [merchantType, setMerchantType] = useState("")
  const [merchantPhone, setMerchantPhone] = useState("")
  
  const storage = new Storage()

  // Tab配置
  const tabs = [
    { id: 'general' as TabType, name: '通用配置' },
    { id: 'merchant' as TabType, name: '商家配置' },
    { id: 'violation' as TabType, name: '违规检测' }
  ]

  // 加载保存的设置
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const savedData = await storage.get("optionsData")
        const savedApiKey = await storage.get("apiKey")
        const session = await storage.get("userSession") as UserSession | null
        
        if (savedData) setData(savedData)
        if (savedApiKey) setApiKey(savedApiKey)
        if (session) {
          setUserSession(session)
          // 使用 userSession 数据设置商家配置的默认值
          setMerchantName(session.userName || "")
          setMerchantPhone(session.phone || "")
        }

        // 加载已保存的商家配置
        const savedMerchantName = await storage.get("merchantName")
        const savedMerchantType = await storage.get("merchantType")
        const savedMerchantPhone = await storage.get("merchantPhone")
        
        if (savedMerchantName) setMerchantName(savedMerchantName)
        if (savedMerchantType) setMerchantType(savedMerchantType)
        if (savedMerchantPhone) setMerchantPhone(savedMerchantPhone)
      } catch (error) {
        console.error("加载设置失败:", error)
      }
    }
    
    loadSettings()
  }, [])

  // 保存设置
  const saveSettings = async () => {
    try {
      await storage.set("optionsData", data)
      await storage.set("apiKey", apiKey)
      setSavedMessage("设置已保存！")
      setTimeout(() => setSavedMessage(""), 3000)
    } catch (error) {
      console.error("保存设置失败:", error)
      setSavedMessage("保存失败，请重试")
    }
  }

  // 保存商家配置
  const saveMerchantConfig = async () => {
    try {
      await storage.set("merchantName", merchantName)
      await storage.set("merchantType", merchantType)
      await storage.set("merchantPhone", merchantPhone)
      setSavedMessage("商家配置已保存！")
      setTimeout(() => setSavedMessage(""), 3000)
    } catch (error) {
      console.error("保存商家配置失败:", error)
      setSavedMessage("保存失败，请重试")
    }
  }

  // 通用配置组件
  const GeneralConfig = () => (
    <div className="space-y-6">
      {/* 基本设置 */}
      <div className="border-b border-gray-200 pb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">基本设置</h2>
        <div className="space-y-4">
          <div>
            <label htmlFor="data-input" className="block text-sm font-medium text-gray-700 mb-2">
              多维表格APPID
            </label>
            <input
              type="text"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
              onChange={(e) => setData(e.target.value)} 
              value={data}
            />
          </div>
          
          <div>
            <label htmlFor="api-key" className="block text-sm font-medium text-gray-700 mb-2">
              多维表格tableID
            </label>
            <input
              type="password"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
              onChange={(e) => setApiKey(e.target.value)} 
              value={apiKey}
            />
          </div>
        </div>
      </div>

      {/* 保存按钮 */}
      <div className="flex items-center justify-between">
        <Button
          onClick={saveSettings}
          variant="default"
          size="default"
        >
          保存设置
        </Button>
        
        {savedMessage && (
          <span className={`text-sm ${savedMessage.includes('失败') ? 'text-red-600' : 'text-green-600'}`}>
            {savedMessage}
          </span>
        )}
      </div>

      {/* 使用说明 */}
      <div className="border-t border-gray-200 pt-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">使用说明</h2>
        <div className="text-gray-600 space-y-2">
          <p>• 如果需要配置自己的多维表格，请先联系我们</p>
          <p>• 所有设置会自动保存到扩展的本地存储中</p>
          <p>• 要访问此页面，可以通过扩展管理页面或者扩展内的设置按钮</p>
          <p>• 多维表格APPID和tableID可以在多维表格的设置中找到</p>
        </div>
      </div>
    </div>
  )

  // 商家配置组件
  const MerchantConfig = () => (
    <div className="space-y-6">
      <div className="border-b border-gray-200 pb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">商家设置</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              店铺名称
            </label>
            <input
              type="text"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
              placeholder="请输入店铺名称"
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              商家类型
            </label>
            <select 
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
              value={merchantType}
              onChange={(e) => setMerchantType(e.target.value)}
            >
              <option value="">请选择商家类型</option>
              <option value="retail">零售商家</option>
              <option value="service">服务商家</option>
              <option value="manufacturer">制造商家</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              联系方式
            </label>
            <input
              type="text"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
              placeholder="请输入联系方式"
              value={merchantPhone}
              disabled={true}
              onChange={(e) => setMerchantPhone(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Button variant="default" size="default" onClick={saveMerchantConfig}>
          保存商家配置
        </Button>
        
        {savedMessage && savedMessage.includes('商家配置') && (
          <span className={`text-sm ${savedMessage.includes('失败') ? 'text-red-600' : 'text-green-600'}`}>
            {savedMessage}
          </span>
        )}
      </div>
    </div>
  )

  // 违规检测组件
  const ViolationConfig = () => (
    <div className="space-y-6">
      <div className="border-b border-gray-200 pb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">违规检测设置</h2>
        <div className="space-y-4">
          <div className="flex items-center space-x-3">
            <input
              type="checkbox"
              id="auto-detect"
              className="h-4 w-4 text-gray-600 focus:ring-gray-500 border-gray-300 rounded"
            />
            <label htmlFor="auto-detect" className="text-sm font-medium text-gray-700">
              启用自动违规检测
            </label>
          </div>

          <div className="flex items-center space-x-3">
            <input
              type="checkbox"
              id="real-time"
              className="h-4 w-4 text-gray-600 focus:ring-gray-500 border-gray-300 rounded"
            />
            <label htmlFor="real-time" className="text-sm font-medium text-gray-700">
              实时监控
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              检测敏感度
            </label>
            <select className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-gray-500">
              <option value="low">低</option>
              <option value="medium">中</option>
              <option value="high">高</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              违规关键词
            </label>
            <textarea
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
              rows={4}
              placeholder="请输入违规关键词，每行一个"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Button variant="default" size="default">
          保存检测配置
        </Button>
      </div>
    </div>
  )

  // 渲染当前激活的内容
  const renderActiveContent = () => {
    switch (activeTab) {
      case 'general':
        return <GeneralConfig />
      case 'merchant':
        return <MerchantConfig />
      case 'violation':
        return <ViolationConfig />
      default:
        return <GeneralConfig />
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="flex">
            {/* 左侧导航 */}
            <div className="w-64 bg-gray-50 border-r border-gray-200">
              <div className="p-6">
                <h1 className="text-xl font-bold text-gray-900 mb-6">
                  极效火眼配置中心
                </h1>
                <nav className="space-y-2">
                  {tabs.map((tab) => (
                    <Button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      variant={activeTab === tab.id ? "default" : "ghost"}
                      className={`w-full justify-start text-left px-3 py-2 h-auto transition-colors duration-200 flex items-center space-x-2 ${
                        activeTab === tab.id
                          ? 'border-r-2 border-gray-900'
                          : ''
                      }`}
                    >
                      <span>{tab.name}</span>
                    </Button>
                  ))}
                </nav>
              </div>
            </div>

            {/* 右侧内容区域 */}
            <div className="flex-1 p-8">
              {renderActiveContent()}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OptionsIndex
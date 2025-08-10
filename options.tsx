import { useState, useEffect } from "react"
import { Storage } from "@plasmohq/storage"

import "globals.css"

function OptionsIndex() {
  const [data, setData] = useState("")
  const [apiKey, setApiKey] = useState("")
  const [savedMessage, setSavedMessage] = useState("")
  
  const storage = new Storage()

  // 加载保存的设置
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const savedData = await storage.get("optionsData")
        const savedApiKey = await storage.get("apiKey")
        
        if (savedData) setData(savedData)
        if (savedApiKey) setApiKey(savedApiKey)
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

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-sm p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            极效AI 扩展选项
          </h1>
          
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    onChange={(e) => setApiKey(e.target.value)} 
                    value={apiKey}
                  />
                </div>
              </div>
            </div>

            {/* 保存按钮 */}
            <div className="flex items-center justify-between">
              <button
                onClick={saveSettings}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition-colors duration-200"
              >
                保存设置
              </button>
              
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
        </div>
      </div>
    </div>
  )
}

export default OptionsIndex
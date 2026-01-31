import React, { useState, useEffect } from "react";
import { PanelRightOpen, PanelRightClose, House, History, CircleUserRound, LogOut, Settings } from "lucide-react"

type SidebarItem = {
  icon: React.ReactNode;
  tooltip: string;
  onClick: () => void;
};

interface SidebarProps {
  onLogout?: () => void;
  onNavigate?: (page: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ onLogout, onNavigate }) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const [collapsed, setCollapsed] = useState(true) // Sidebar 折叠状态

  const items: SidebarItem[] = [
    {
      icon: <House size={18} />,
      tooltip: "首页",
      onClick: () => {
        onNavigate?.('home')
        setCollapsed(true)
      }
    },
    {
      icon: <History size={18} />,
      tooltip: "历史记录",
      onClick: () => {
        try {
          chrome.tabs.create({
            url: "./tabs/history.html"
          })
        } catch (e) {
          console.error('Failed to open history tab:', e)
        } finally {
          setCollapsed(true)
        }
      }
    },
    {
      icon: <CircleUserRound size={18} />,
      tooltip: "我的账户",
      onClick: () => {
        onNavigate?.('profile')
        setCollapsed(true)
      }
    },
    {
      icon: <LogOut size={18} />,
      tooltip: "登出",
      onClick: () => {
        onLogout?.()
      }
    }
  ];

  return (
    <>
      <button
        className={`fixed z-50 left-auto right-4 top-4 p-1 rounded hover:text-gray-700 ${collapsed ? "block" : "hidden"}`}
        onClick={() => setCollapsed(!collapsed)}
      >
        <PanelRightOpen />
      </button>
      <div className={`fixed right-0 top-0 h-full ${collapsed ? "w-0 overflow-hidden opacity-0" : "w-16 opacity-100"} bg-gray-900 flex flex-col justify-between items-center py-4 z-50 transition-all duration-300`}>
        <div>
          {/* 折叠按钮 */}
          <button
            className="mb-16 p-2 rounded hover:bg-gray-700 text-white transition-colors"
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? (
              // 展开图标
              <PanelRightClose />
            ) : (
              // 收起图标
              <PanelRightClose />
            )}
          </button>
          <div className="space-y-4">
            {items.map((item, idx) => (
              <div
                key={idx}
                className="relative flex flex-col items-center group"
                onMouseEnter={() => setHovered(idx)}
                onMouseLeave={() => setHovered(null)}
              >
                <button 
                  className="p-2 rounded-lg hover:bg-gray-700 transition-colors text-white"
                  onClick={item.onClick}
                >
                  {item.icon}
                </button>
                {!collapsed && hovered === idx && (
                  <div className="absolute right-[51px] top-1/2 -translate-y-1/2 bg-black text-white text-xs rounded px-2 py-1 whitespace-nowrap shadow-lg">
                    {item.tooltip}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        
        {/* 设置按钮 */}
        <div className="relative flex flex-col items-center group">
          <button 
            className="p-2 rounded-lg hover:bg-gray-700 transition-colors text-white"
            onClick={() => {
              setCollapsed(true)
              if (chrome?.runtime?.openOptionsPage) {
                chrome.runtime.openOptionsPage()
              } else {
                const optionsUrl = chrome.runtime.getURL('options.html')
                chrome.tabs.create({ url: optionsUrl })
              }
            }}
            onMouseEnter={() => setHovered(-1)}
            onMouseLeave={() => setHovered(null)}
          >
            <Settings size={18} />
          </button>
          {!collapsed && hovered === -1 && (
            <div className="absolute right-[50px] top-1/2 -translate-y-1/2 bg-black text-white text-xs rounded px-2 py-1 whitespace-nowrap shadow-lg">
              设置
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Sidebar;
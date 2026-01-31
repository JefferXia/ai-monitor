chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(error => console.error(error));

// 获取特定网站的 favicon
function getCustomFavicon(url: string): string | null {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();
    
    // 淘宝网
    if (hostname.includes('taobao.com')) {
      return 'https://www.taobao.com/favicon.ico';
    }
    
    // 天猫
    if (hostname.includes('tmall.com')) {
      return 'https://img.alicdn.com/tfs/TB1XlF3RpXXXXc6XXXXXXXXXXXX-16-16.png';
    }
    
    // 京东
    if (hostname.includes('jd.com')) {
      return 'https://www.jd.com/favicon.ico';
    }
    
    return 'https://eye.ultimateai.vip/favicon.ico';
  } catch (error) {
    console.error('Invalid URL:', url);
    return null;
  }
}

// 监听标签页变化
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    // 获取当前活动标签页信息
    const tab = await chrome.tabs.get(activeInfo.tabId);
    
    // 向 sidepanel 发送消息通知标签页变化
    chrome.runtime.sendMessage({
      type: 'TAB_CHANGED',
      tabId: activeInfo.tabId,
      tab: {
        id: tab.id,
        title: tab.title,
        url: tab.url,
        favIconUrl: tab.favIconUrl || getCustomFavicon(tab.url || '') || ''
      }
    }).catch(error => {
      // sidepanel 可能没有打开，忽略错误
      console.log('Sidepanel not open:', error);
    });
  } catch (error) {
    console.error('Error handling tab activation:', error);
  }
});

// 监听标签页更新（页面加载完成）
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active) {
    try {
      // 向 sidepanel 发送消息通知页面加载完成
      chrome.runtime.sendMessage({
        type: 'PAGE_LOADED',
        tabId: tabId,
        tab: {
          id: tab.id,
          title: tab.title,
          url: tab.url,
          favIconUrl: tab.favIconUrl || getCustomFavicon(tab.url || '') || ''
        }
      }).catch(error => {
        // sidepanel 可能没有打开，忽略错误
        console.log('Sidepanel not open:', error);
      });
    } catch (error) {
      console.error('Error handling page load:', error);
    }
  }
});

// 监听来自content script的fetch请求
chrome.runtime.onMessage.addListener(async (request, sender, sendResponse) => {
  if (request.type === 'EXECUTION_FETCH') {
    try {
      const result = await handleExecutionFetch(request.body, sender);
      sendResponse({ success: true, data: result });
    } catch (error) {
      sendResponse({ success: false, error: error instanceof Error ? error.message : String(error) });
    }
    return true; // 表示异步响应
  }
});

async function handleExecutionFetch(body: Array<any>, sender: chrome.runtime.MessageSender) {
  try {
    console.log('handleExecutionFetch开始，参数:', body, '标签页ID:', sender.tab?.id);
    const injectionResults = await chrome.scripting.executeScript({
      world: "MAIN" as chrome.scripting.ExecutionWorld,
      target: { tabId: sender.tab?.id! },
      // @ts-ignore
      func: (body) => fetch(...body).then(res => res.json()),
      args: [body]
    });
    return injectionResults?.[0]?.result;
  } catch (error) {
    console.error("执行fetch请求失败:", error);
    throw error;
  }
}

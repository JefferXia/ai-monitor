import type { PlasmoMessaging } from "@plasmohq/messaging"

const SERVER_URL = process.env.PLASMO_PUBLIC_API_URL;

// 用户详情请求接口定义
export interface UserDetailsRequest {
  user_id: string;
}

export interface UserDetailsResponse {
  success: boolean;
  data?: {
    name: string;
    phone: string;
    balance: number;
    weiTotal: string;
  };
  error?: string;
}

// 获取用户详情的核心函数
export async function getUserDetails(userId: string) {
  try {
    const response = await fetch(`${SERVER_URL}/api/user/details`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json" 
      },
      body: JSON.stringify({ user_id: userId })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const result = await response.json()
    
    if(result.success) {
      return result
    }
    return null
  } catch (error) {
    console.error("获取用户详情失败:", error);
    throw error;
  }
}

// @plasmohq/messaging 处理器
const handler: PlasmoMessaging.MessageHandler<UserDetailsRequest, UserDetailsResponse> = async (req, res) => {
  try {
    if (!req.body.user_id) {
      res.send({
        success: false,
        error: "user_id 参数不能为空"
      });
      return;
    }

    // 获取用户详情
    const userData = await getUserDetails(req.body.user_id);
    console.log('用户详情获取成功:', userData);
    
    res.send({
      success: true,
      data: userData
    });
  } catch (error) {
    console.error("获取用户详情错误:", error);
    res.send({
      success: false,
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

// 默认导出，@plasmohq/messaging 需要
export default handler; 
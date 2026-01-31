import type { PlasmoMessaging } from "@plasmohq/messaging"

const FEISHU_APP_ID = 'cli_a82945ae32e5500b';
const FEISHU_APP_SECRET = 'kRCm9WKZFCZi2cDddpjn7KeAGlM1AM1s';

// 请求和响应接口定义
export interface BitableUpdateRequest {
  videoId: string
  videoTitle: string
  videoUrl: string
  videoDuration: string
  transcript: string
}

export interface BitableUpdateResponse {
  success: boolean
  data?: any
  error?: string
}

// 飞书 API 核心函数
export async function getBitableTenantAccessToken(): Promise<string> {
  const response = await fetch(
    "https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        app_id: FEISHU_APP_ID,
        app_secret: FEISHU_APP_SECRET,
      }),
    }
  );
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      `HTTP error! Status: ${response.status}, Message: ${errorData.msg || JSON.stringify(errorData)}`
    );
  }
  const data = await response.json();
  if (data.code !== 0) {
    throw new Error(`Feishu API error! Code: ${data.code}, Message: ${data.msg}`);
  }
  return data.tenant_access_token;
}

export async function addBitableRow(
  FEISHU_BTABLE_APP_ID: string,
  FEISHU_BTABLE_TABLE_ID: string,
  accessToken: string,
  recordData: any
): Promise<any> {
  const url = `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_BTABLE_APP_ID}/tables/${FEISHU_BTABLE_TABLE_ID}/records`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ fields: recordData }),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      `HTTP 错误！状态码: ${response.status}，消息: ${errorData.msg || JSON.stringify(errorData)}`
    );
  }
  const data = await response.json();
  if (data.code !== 0) {
    throw new Error(`飞书 API 错误！错误码: ${data.code}，消息: ${data.msg}`);
  }
  return data.data.record;
}

// @plasmohq/messaging 处理器
const handler: PlasmoMessaging.MessageHandler<BitableUpdateRequest, BitableUpdateResponse> = async (req, res) => {
  try {
    const { videoId, videoTitle, videoUrl, videoDuration, transcript } = req.body;
    
    // 1. 获取飞书访问令牌
    const token = await getBitableTenantAccessToken();
    console.log('飞书token获取成功');
    
    // 2. 构造多维表格记录数据
    const recordData = {
      视频ID: videoId,
      视频标题: videoTitle,
      视频链接: {
        text: videoUrl,
        link: videoUrl,
      },
      视频脚本: transcript,
      时长: videoDuration,
    };
    
    // 3. 添加多维表格记录
    const record = await addBitableRow("MurobdnQDa3ELTs4osGcOG1anCd", "tblAzjrkKWStnToL", token, recordData);
    console.log('飞书记录创建成功:', record.fields);
    
    res.send({
      success: true,
      data: record
    });
  } catch (error) {
    console.error("Bitable update error:", error);
    res.send({
      success: false,
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

// 默认导出，@plasmohq/messaging 需要
export default handler;

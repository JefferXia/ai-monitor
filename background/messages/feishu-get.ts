import type { PlasmoMessaging } from "@plasmohq/messaging"

// 飞书多维表格获取记录模块
// 基于 feishu-upload.ts 结构开发
const SERVER_URL = process.env.PLASMO_PUBLIC_API_URL;
const FEISHU_APP_ID = process.env.PLASMO_PUBLIC_FEISHU_APP_ID;
const FEISHU_APP_SECRET = process.env.PLASMO_PUBLIC_FEISHU_APP_SECRET;
const FEISHU_BTABLE_APP_ID = "UJMcbfXkEax6ntsywBBcwaeYnWf";
const FEISHU_BTABLE_TABLE_ID = "tblQOR9Y2hsBjcBb";

// 飞书多维表格记录查询接口定义
export interface FeishuFilterCondition {
  field_name: string;
  operator: "is" | "isNot" | "contains" | "doesNotContain" | "isEmpty" | "isNotEmpty" | "isGreater" | "isGreaterEqual" | "isLess" | "isLessEqual";
  value: string[];
}

export interface FeishuFilter {
  conjunction: "and" | "or";
  conditions: FeishuFilterCondition[];
}

export interface FeishuSort {
  field_name: string;
  desc?: boolean;
}

export interface FeishuSearchRequest {
  filter?: FeishuFilter;
  sort?: FeishuSort[];
  page_size?: number;
  page_token?: string;
}

export interface FeishuRecord {
  record_id: string;
  fields: {
    [key: string]: any;
  };
  created_by?: {
    id: string;
    name: string;
  };
  created_time?: number;
  last_modified_by?: {
    id: string;
    name: string;
  };
  last_modified_time?: number;
}

export interface FeishuSearchResponse {
  has_more: boolean;
  page_token?: string;
  total: number;
  items: FeishuRecord[];
}

// 消息处理器接口定义
export interface FeishuGetRequest {
  userId: string;
  filter?: FeishuFilter;
  sort?: FeishuSort[];
  page_size?: number;
  page_token?: string;
}

export interface FeishuGetResponse {
  success: boolean;
  data?: FeishuSearchResponse;
  error?: string;
  update_account?: number;
}

// 飞书 API 核心函数 - 复用 token 获取函数
export async function getFeishuTenantAccessToken(): Promise<string> {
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

// 查询飞书多维表格记录
export async function searchFeishuBitableRecords(
  accessToken: string,
  searchParams: FeishuSearchRequest = {}
): Promise<FeishuSearchResponse> {
  const url = `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_BTABLE_APP_ID}/tables/${FEISHU_BTABLE_TABLE_ID}/records/search`;
  
  const requestBody: FeishuSearchRequest = {
    page_size: searchParams.page_size || 10,
    ...searchParams
  };

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(requestBody),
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

  return data.data;
}

export async function postFeishuBitableRecords(
  searchResult: FeishuSearchResponse,
  userId: string
) {
  const f = searchResult.items[0]?.fields || {}
  const user_id = userId 

  const payload = {
    user_id,
    phone: f["用户手机"] || "",
    product_id: Array.isArray(f["商品ID"]) ? f["商品ID"][0]?.text : f["商品ID"],
    product_name: f["商品链接"].text || "",
    product_url: f["商品链接"].link || "",
    image_caption: f["图片文案"] ? f["图片文案"][0]?.text : "",
    report: f["检测报告"] ? f["检测报告"][0]?.text : ""
  }

  try {
    const resp = await fetch(`${SERVER_URL}/api/add-wei`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
    if (!resp.ok) {
      console.warn(
        `转发失败 status=${resp.status}`
      )
    }
    return resp.json()
  } catch (e) {
    console.error(
      `转发异常:`,
      e instanceof Error ? e.message : String(e)
    )
  }
}

// @plasmohq/messaging 处理器
const handler: PlasmoMessaging.MessageHandler<FeishuGetRequest, FeishuGetResponse> = async (req, res) => {
  try {
    console.log("收到获取记录请求:", req.body);
    
    // 1. 获取飞书访问令牌
    const token = await getFeishuTenantAccessToken();
    console.log('飞书token获取成功');
    
    // 2. 查询多维表格记录
    const searchResult = await searchFeishuBitableRecords(token, {
      filter: req.body.filter,
      sort: [
        {
          "field_name": "日期",
          "desc": true
        }
      ],
      page_size: 1
    });
    console.log('飞书记录查询结果:', searchResult);

    const f = searchResult.items[0]?.fields || {}
    if(f["检测报告"]) {     
      // 3. 将每条记录的关键字段转发到本地接口
      const postResult = await postFeishuBitableRecords(searchResult, req.body.userId);
      console.log('飞书记录转发结果:', postResult);
      res.send({
        success: true,
        data: searchResult,
        update_account: postResult?.balance
      });
    } else {
      res.send({
        success: true,
        data: searchResult
      });
    }       
    
  } catch (error) {
    console.error("Feishu get records error:", error);
    res.send({
      success: false,
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

// 默认导出，@plasmohq/messaging 需要
export default handler; 
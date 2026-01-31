import type { PlasmoMessaging } from "@plasmohq/messaging"
import { getBitableTenantAccessToken } from "./bitable-update"

// 飞书多维表格记录查询接口定义
export interface BitableFilterCondition {
  field_name: string;
  operator: "is" | "isNot" | "contains" | "doesNotContain" | "isEmpty" | "isNotEmpty" | "isGreater" | "isGreaterEqual" | "isLess" | "isLessEqual";
  value: string[];
}

export interface BitableFilter {
  conjunction: "and" | "or";
  conditions: BitableFilterCondition[];
}

export interface BitableSort {
  field_name: string;
  desc?: boolean;
}

export interface BitableSearchRequest {
  filter?: BitableFilter;
  sort?: BitableSort[];
  page_size?: number;
  page_token?: string;
}

export interface BitableRecord {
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

export interface BitableSearchResponse {
  has_more: boolean;
  page_token?: string;
  total: number;
  items: BitableRecord[];
}

// 消息处理器接口定义
export interface BitableGetRequest {
  userId?: string;
  filter?: BitableFilter;
  sort?: BitableSort[];
  page_size?: number;
  page_token?: string;
}

export interface BitableGetResponse {
  success: boolean;
  data?: BitableSearchResponse;
  error?: string;
}

export async function addBitableRow(
  Bitable_BTABLE_APP_ID: string,
  Bitable_BTABLE_TABLE_ID: string,
  accessToken: string,
  recordData: any
): Promise<any> {
  const url = `https://open.Bitable.cn/open-apis/bitable/v1/apps/${Bitable_BTABLE_APP_ID}/tables/${Bitable_BTABLE_TABLE_ID}/records`;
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

// 查询飞书多维表格记录
export async function queryBitableRecords(
  Bitable_BTABLE_APP_ID: string,
  Bitable_BTABLE_TABLE_ID: string,
  accessToken: string,
  searchParams: BitableSearchRequest = {}
): Promise<BitableSearchResponse> {
  const url = `https://open.feishu.cn/open-apis/bitable/v1/apps/${Bitable_BTABLE_APP_ID}/tables/${Bitable_BTABLE_TABLE_ID}/records/search`;
  
  const requestBody: BitableSearchRequest = {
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

// @plasmohq/messaging 处理器
const handler: PlasmoMessaging.MessageHandler<BitableGetRequest, BitableGetResponse> = async (req, res) => {
  try {
    console.log("收到获取记录请求:", req.body);
    
    // 1. 获取飞书访问令牌
    const token = await getBitableTenantAccessToken();
    console.log('bitable-query-飞书token获取成功');
    
    // 2. 查询多维表格记录
    const searchResult = await queryBitableRecords("MurobdnQDa3ELTs4osGcOG1anCd", "tblAzjrkKWStnToL", token, {
      filter: req.body.filter,
      sort: [
        {
          "field_name": "创建日期",
          "desc": true
        }
      ],
      page_size: 1
    });
    console.log('bitable-query-飞书记录查询结果:', searchResult);
    
    res.send({
      success: true,
      data: searchResult,
    });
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

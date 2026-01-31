import type { PlasmoMessaging } from "@plasmohq/messaging"
import { extractProductId } from "../../lib/utils"
import { postFeishuBitableRecords } from "./feishu-get"

// 飞书 API 工具模块和消息处理器
// 迁移自 FullCap/chrome/popup/popup.js

const FEISHU_APP_ID = process.env.PLASMO_PUBLIC_FEISHU_APP_ID;
const FEISHU_APP_SECRET = process.env.PLASMO_PUBLIC_FEISHU_APP_SECRET;
const FEISHU_BTABLE_APP_ID = "UJMcbfXkEax6ntsywBBcwaeYnWf";
const FEISHU_BTABLE_TABLE_ID = "tblQOR9Y2hsBjcBb";

// 飞书 API 接口定义
export interface FeishuUploadResult {
  file_token: string;
  // 其他字段可按需补充
}

export interface FeishuBitableRecord {
  商品ID?: string;
  商品链接: {
    text: string;
    link: string;
  };
  原图: Array<{ file_token: string }>;
  用户手机?: string;
  // 可扩展其他字段
}

// 消息处理器接口定义
export interface FeishuUploadRequest {
  userId: string
  blobData: number[]
  blobType: string
  fileName: string
  tabTitle: string
  tabUrl: string
  phone?: string
  productId?: string
}

export interface FeishuUploadResponse {
  success: boolean
  data?: {
    file_token: string
    record: any
  }
  error?: string
}

// 飞书 API 核心函数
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

export async function uploadFeishuImage(
  accessToken: string,
  blob: Blob,
  fileName: string,
  parentNode: string = FEISHU_BTABLE_APP_ID,
  parentType: string = "bitable_image"
): Promise<FeishuUploadResult> {
  const formData = new FormData();
  formData.append("file_name", fileName);
  formData.append("parent_type", parentType);
  formData.append("parent_node", parentNode);
  formData.append("size", blob.size.toString());
  formData.append("file", blob, fileName);

  const response = await fetch(
    "https://open.feishu.cn/open-apis/drive/v1/medias/upload_all",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: formData,
    }
  );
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

export async function addFeishuBitableRecord(
  accessToken: string,
  recordData: FeishuBitableRecord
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
const handler: PlasmoMessaging.MessageHandler<FeishuUploadRequest, FeishuUploadResponse> = async (req, res) => {
  try {
    console.log("收到上传请求:", req.body);
    
    // 1. 重新构造 Blob 对象
    const blob = new Blob([new Uint8Array(req.body.blobData)], { type: req.body.blobType })
    
    // 2. 获取飞书访问令牌
    const token = await getFeishuTenantAccessToken()
    console.log('飞书token', token)
    
    // 3. 上传图片到飞书
    const uploadResult = await uploadFeishuImage(
      token,
      blob,
      req.body.fileName,
      FEISHU_BTABLE_APP_ID
    )
    console.log('飞书uploadResult', uploadResult)

    // 获取商品ID，优先使用前端传递的，否则从URL提取
    const productId = extractProductId(req.body.tabUrl)
    let tabLink = req.body.tabUrl
    if(tabLink.includes("haohuo.jinritemai.com")) {
      tabLink = `https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=${productId}&origin_type=604`
    }
    
    // 4. 添加多维表格记录
    const record = await addFeishuBitableRecord(token, {
      用户手机: req.body.phone,
      商品ID: productId,
      商品链接: {
        text: req.body.tabTitle,
        link: tabLink,
      },
      原图: [
        {
          file_token: uploadResult.file_token,
        },
      ],
    })
    console.log('飞书记录record', record.fields)

    // 5、同步数据库
    const postResult = await postFeishuBitableRecords({
      has_more: false,
      total: 1,
      items: [{record_id: record.record_id, fields: record.fields}],
    }, req.body.userId);
    console.log('飞书记录转发结果:', postResult);
    
    res.send({
      success: true,
      data: {
        file_token: uploadResult.file_token,
        record: record
      }
    })
  } catch (error) {
    console.error("Feishu upload error:", error)
    res.send({
      success: false,
      error: error instanceof Error ? error.message : String(error)
    })
  }
}

// 默认导出，@plasmohq/messaging 需要
export default handler 
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * 从URL中提取商品ID
 * 支持从URL参数和路径中提取ID
 * @param url - 要解析的URL字符串
 * @returns 商品ID字符串，如果未找到则返回null
 */
export function extractProductId(url: string): string | null {
  try {
    // 尝试从URL参数中获取ID
    const urlObj = new URL(url)
    let productId = urlObj.searchParams.get('id')
    
    // 如果URL参数中没有找到，尝试从路径中提取
    if (!productId) {
      const regex = /\/(\d+)\.html/
      const match = url.match(regex)
      
      if (match && match[1]) {
        productId = match[1]
      }
    }
    
    return productId
  } catch (error) {
    console.error('提取商品ID失败:', error)
    return null
  }
}

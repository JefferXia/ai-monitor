import { sendToBackground } from "@plasmohq/messaging"
import { Storage } from "@plasmohq/storage"

export interface UserSession {
  phone: string
  userId: string
  userName: string
  balance: number
  grade?: string
}

export interface PointCheckResult {
  success: boolean
  balance?: number
  error?: string
}

/**
 * 通用积分余额检查服务
 */
export class PointService {
  private storage: Storage

  constructor() {
    this.storage = new Storage()
  }

  /**
   * 检查用户积分余额
   * @param userId 用户ID
   * @param updateSession 是否更新本地用户会话（可选）
   * @returns 积分余额检查结果
   */
  async checkBalance(userId: string, updateSession: boolean = false): Promise<PointCheckResult> {
    try {
      if (!userId) {
        return {
          success: false,
          error: "用户ID不能为空"
        }
      }

      const response = await sendToBackground({
        name: "check-point",
        body: { userId }
      })

      if (response.success) {
        const balance = response.data

        // 如果需要更新本地会话
        if (updateSession) {
          await this.updateUserBalance(balance)
        }

        return {
          success: true,
          balance
        }
      } else {
        return {
          success: false,
          error: response.error || "检查积分余额失败"
        }
      }
    } catch (error) {
      console.error("检查积分余额发生错误:", error)
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error)
      }
    }
  }

  /**
   * 检查余额是否足够
   * @param userId 用户ID
   * @param requiredPoints 需要的积分数
   * @param updateSession 是否更新本地用户会话
   * @returns 检查结果，包含余额信息和是否足够的判断
   */
  async checkSufficientBalance(
    userId: string, 
    requiredPoints: number, 
    updateSession: boolean = false
  ): Promise<PointCheckResult & { sufficient?: boolean }> {
    const result = await this.checkBalance(userId, updateSession)
    
    if (result.success && result.balance !== undefined) {
      return {
        ...result,
        sufficient: result.balance >= requiredPoints
      }
    }

    return result
  }

  /**
   * 更新用户本地会话中的余额
   * @param newBalance 新的余额
   */
  private async updateUserBalance(newBalance: number): Promise<void> {
    try {
      const userSession = await this.storage.get("userSession") as UserSession | null
      if (userSession) {
        const updatedSession = {
          ...userSession,
          balance: newBalance
        }
        await this.storage.set("userSession", updatedSession)
      }
    } catch (error) {
      console.error("更新用户会话失败:", error)
    }
  }

  /**
   * 更新或创建用户会话
   * @param userData 用户数据，包含必要的用户信息
   * @returns 是否更新成功
   */
  async updateUserSession(userData: Partial<UserSession>): Promise<boolean> {
    try {
      const existingSession = await this.storage.get("userSession") as UserSession | null
      
      if (existingSession) {
        // 如果存在会话，则更新
        const updatedSession = {
          ...existingSession,
          ...userData
        }
        await this.storage.set("userSession", updatedSession)
      } else {
        // 如果不存在会话，则创建新的
        const newSession: UserSession = {
          phone: userData.phone || "",
          userId: userData.userId || "",
          userName: userData.userName || "",
          balance: userData.balance || 0
        }
        await this.storage.set("userSession", newSession)
      }
      
      return true
    } catch (error) {
      console.error("更新用户会话失败:", error)
      return false
    }
  }

  /**
   * 获取本地存储的用户会话
   * @returns 用户会话信息
   */
  async getUserSession(): Promise<UserSession | null> {
    try {
      return await this.storage.get("userSession") as UserSession | null
    } catch (error) {
      console.error("获取用户会话失败:", error)
      return null
    }
  }

  /**
   * 便捷方法：检查当前用户的积分余额
   * @param updateSession 是否更新本地用户会话
   * @returns 积分余额检查结果
   */
  async checkCurrentUserBalance(updateSession: boolean = true): Promise<PointCheckResult> {
    const userSession = await this.getUserSession()
    
    if (!userSession?.userId) {
      return {
        success: false,
        error: "用户未登录"
      }
    }

    return this.checkBalance(userSession.userId, updateSession)
  }

  /**
   * 便捷方法：检查当前用户积分是否足够
   * @param requiredPoints 需要的积分数
   * @param updateSession 是否更新本地用户会话
   * @returns 检查结果
   */
  async checkCurrentUserSufficientBalance(
    requiredPoints: number, 
    updateSession: boolean = true
  ): Promise<PointCheckResult & { sufficient?: boolean }> {
    const userSession = await this.getUserSession()
    
    if (!userSession?.userId) {
      return {
        success: false,
        error: "用户未登录"
      }
    }

    return this.checkSufficientBalance(userSession.userId, requiredPoints, updateSession)
  }
}

// 导出单例实例
export const pointService = new PointService()

// 导出便捷方法（向后兼容）
export const checkBalance = pointService.checkCurrentUserBalance.bind(pointService)
export const checkSufficientBalance = pointService.checkCurrentUserSufficientBalance.bind(pointService)

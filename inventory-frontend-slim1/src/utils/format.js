// 格式化工具函数
import dayjs from 'dayjs'

/**
 * 格式化日期时间
 * @param {string|Date} date - 日期
 * @returns {string} 格式化后的字符串 YYYY-MM-DD HH:mm:ss
 */
export function formatDateTime(date) {
  if (!date) return '-'
  return dayjs(date).format('YYYY-MM-DD HH:mm:ss')
}

/**
 * 格式化日期
 * @param {string|Date} date - 日期
 * @returns {string} 格式化后的字符串 YYYY-MM-DD
 */
export function formatDate(date) {
  if (!date) return '-'
  return dayjs(date).format('YYYY-MM-DD')
}

/**
 * 格式化金额
 * @param {number} amount - 金额
 * @returns {string} 格式化后的字符串 ¥xxx.xx
 */
export function formatMoney(amount) {
  if (amount === null || amount === undefined) return '-'
  return `¥${Number(amount).toFixed(2)}`
}

/**
 * 获取库存状态
 * @param {number} quantity - 当前库存
 * @param {number} safeStock - 安全库存
 * @returns {Object} 状态对象 { type: 'success'|'warning'|'danger', text: string }
 */
export function getStockStatus(quantity, safeStock) {
  if (quantity === 0) {
    return { type: 'danger', text: '缺货' }
  }
  if (quantity <= (safeStock || 0)) {
    return { type: 'warning', text: '低库存' }
  }
  return { type: 'success', text: '正常' }
}

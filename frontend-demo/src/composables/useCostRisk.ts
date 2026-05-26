export type RiskLevel = 'HIGH' | 'MEDIUM' | 'LOW' | 'NORMAL' | 'PENDING'

export interface CostSubItem {
  code: string
  name: string
}

export const COST_SUB_ITEMS: CostSubItem[] = [
  { code: 'LABOR', name: '人工成本' },
  { code: 'EQUIP', name: '设备成本' },
  { code: 'ENERGY', name: '能源成本' },
  { code: 'OTHER', name: '其他/外包' },
  { code: 'REPAIR', name: '维修备件' },
  { code: 'DOWN', name: '停机损失' },
]

/** 执行率 = 实际/计划×100；无计划时返回 null */
export function calcExecRate(actual: number, plan: number): number | null {
  if (plan <= 0) return null
  return Math.round((actual / plan) * 1000) / 10
}

export function calcVariance(actual: number, plan: number): number {
  return actual - plan
}

/**
 * 成本风险：超 110% 高；100–110% 中；<95% 节余低；95–100% 正常；无计划待算
 */
export function calcRiskLevel(rate: number | null, opts?: { overStandard?: boolean }): RiskLevel {
  if (rate === null) return 'PENDING'
  if (opts?.overStandard || rate > 110) return 'HIGH'
  if (rate > 100) return 'MEDIUM'
  if (rate < 95) return 'LOW'
  return 'NORMAL'
}

export function riskLevelLabel(level: RiskLevel): string {
  const map: Record<RiskLevel, string> = {
    HIGH: '高风险',
    MEDIUM: '中风险',
    LOW: '节余',
    NORMAL: '正常',
    PENDING: '待归集',
  }
  return map[level]
}

export function riskTagType(level: RiskLevel): 'danger' | 'warning' | 'success' | 'info' {
  if (level === 'HIGH') return 'danger'
  if (level === 'MEDIUM') return 'warning'
  if (level === 'LOW') return 'success'
  return 'info'
}

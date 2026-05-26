<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
import {
  calcExecRate,
  calcVariance,
  calcRiskLevel,
  riskLevelLabel,
  riskTagType,
  type RiskLevel,
} from '@/composables/useCostRisk'
import { demoOperationCosts, demoGmStats, workOrderPath } from '@/demo/store'

const router = useRouter()
const route = useRoute()

const costBreakdownRef = ref<HTMLDivElement>()
const energyTrendRef = ref<HTMLDivElement>()
const profitCompareRef = ref<HTMLDivElement>()
const budgetCompareRef = ref<HTMLDivElement>()
const riskVarianceRef = ref<HTMLDivElement>()
let costBreakdownChart: echarts.ECharts | null = null
let energyTrendChart: echarts.ECharts | null = null
let profitCompareChart: echarts.ECharts | null = null
let budgetCompareChart: echarts.ECharts | null = null
let riskVarianceChart: echarts.ECharts | null = null

const activeTab = ref('risk')
const bizFilter = ref('ALL')
const riskLevelFilter = ref<'ALL' | RiskLevel>('ALL')
const profitDrawer = ref(false)
const riskDrawer = ref(false)
const selectedRow = ref<OperationCostRow | null>(null)
const selectedRisk = ref<RiskLine | null>(null)

type AnalysisDim = 'operation' | 'equipment' | 'labor' | 'energy' | 'ticket'

interface RiskLine {
  id: string
  bizType: BizType | 'PORT'
  bizLabel: string
  dim: AnalysisDim
  dimLabel: string
  itemCode: string
  itemName: string
  objectLabel: string
  objectId?: string
  plan: number
  actual: number
  variance: number
  rate: number | null
  risk: RiskLevel
  dataSource: string
  unit: string
  drillType?: 'ticket' | 'device' | 'team' | 'energy'
}

type BizType = 'BULK' | 'CONTAINER' | 'TRANSIT' | 'WASTE'

interface OperationCostRow {
  no: string
  workOrderId: string
  planId: string
  chargeNo: string
  ship: string
  customer: string
  berth: string
  cargoType: string
  bizType: BizType
  totalCost: number
  budgetCost: number
  laborCost: number
  equipCost: number
  energyCost: number
  otherCost: number
  planLabor: number
  planEquip: number
  planEnergy: number
  planOther: number
  ton: number
  costPerTon: number
  standardCostPerTon: number
  revenue: number
  contractRate: number
  settleStatus: string
}

const bizTypeLabels: Record<BizType, string> = {
  BULK: '散杂货',
  CONTAINER: '集装箱',
  TRANSIT: '中转库',
  WASTE: '废土外运',
}

const dimLabels: Record<AnalysisDim, string> = {
  operation: '作业归集',
  equipment: '设备',
  labor: '人工',
  energy: '能源',
  ticket: '单票',
}

function enrichLine(partial: Omit<RiskLine, 'variance' | 'rate' | 'risk'> & { overStandard?: boolean }): RiskLine {
  const { overStandard, ...rest } = partial
  const variance = calcVariance(rest.actual, rest.plan)
  const rate = calcExecRate(rest.actual, rest.plan)
  const risk = calcRiskLevel(rate, { overStandard })
  return { ...rest, variance, rate, risk }
}

const kpis = computed(() => {
  const rows = filteredOperationCosts.value
  const totalCost = rows.reduce((s, r) => s + r.totalCost, 0)
  const totalRevenue = rows.reduce((s, r) => s + r.revenue, 0)
  const totalProfit = totalRevenue - totalCost
  const margin = totalRevenue ? Math.round(totalProfit / totalRevenue * 100) : 0
  const tons = rows.filter(r => r.bizType !== 'CONTAINER').reduce((s, r) => s + r.ton, 0)
  const costPerTon = tons ? Math.round(totalCost / tons) : 0
  const highCount = filteredRiskLines.value.filter(r => r.risk === 'HIGH').length
  return [
    { label: '高风险子项', value: String(highCount), unit: '项', color: highCount ? '#ef4444' : '#10b981', tab: 'risk' },
    { label: '本月归集成本', value: (totalCost / 10000).toFixed(1), unit: '万元', color: '#ef4444', tab: 'operation' },
    { label: '综合毛利率', value: String(margin), unit: '%', color: margin >= 25 ? '#10b981' : '#f59e0b', tab: 'profit' },
    { label: '单吨成本', value: String(costPerTon), unit: '元/吨', color: '#f59e0b', tab: 'operation' },
    { label: '预算执行率', value: '96.2', unit: '%', color: '#6366f1', tab: 'budget' },
    { label: '碳排放', value: '1,240', unit: 'tCO₂', color: '#94a3b8', tab: 'energy' },
  ]
})

const alerts = computed(() => {
  const list: { level: 'warning' | 'error' | 'info'; text: string }[] = []
  for (const r of filteredRiskLines.value.filter(x => x.risk === 'HIGH').slice(0, 3)) {
    list.push({
      level: 'warning',
      text: `[${r.bizLabel}] ${r.itemName}（${r.objectLabel}）执行率 ${r.rate ?? '-'}%，偏差 +¥${r.variance.toLocaleString()}，来源：${r.dataSource}`,
    })
  }
  const overTickets = filteredOperationCosts.value.filter(r => r.costPerTon > r.standardCostPerTon)
  for (const t of overTickets.slice(0, 2)) {
    list.push({
      level: 'error',
      text: `${t.ship} 单吨成本 ${t.costPerTon} 元超过标准 ${t.standardCostPerTon} 元，建议核查工单 ${t.workOrderId}`,
    })
  }
  if (!list.length) {
    list.push({ level: 'info', text: '当前筛选范围内无高风险子项，能源成本占比 20.6%，岸电接电率 68%' })
  }
  return list
})

const operationCosts = demoOperationCosts

const queryShip = computed(() => (route.query.ship ? String(route.query.ship) : ''))
const queryCustomer = computed(() => (route.query.customer ? decodeURIComponent(String(route.query.customer)) : ''))

const filteredOperationCosts = computed(() => {
  let list = operationCosts.value
  if (bizFilter.value !== 'ALL') list = list.filter(r => r.bizType === bizFilter.value)
  if (queryShip.value) list = list.filter(r => r.ship.includes(queryShip.value))
  if (queryCustomer.value) list = list.filter(r => r.customer.includes(queryCustomer.value))
  return list
})

watch(() => route.query.tab, (t) => {
  if (t && typeof t === 'string') activeTab.value = t
}, { immediate: true })

const profitRows = computed(() => filteredOperationCosts.value.map(c => ({
  ...c,
  grossProfit: c.revenue - c.totalCost,
  grossMargin: Math.round((c.revenue - c.totalCost) / c.revenue * 100),
  profitPerUnit: Math.round((c.revenue - c.totalCost) / c.ton),
  budgetVariance: c.budgetCost - c.totalCost,
  overStandard: c.costPerTon > c.standardCostPerTon,
})))

const cargoProfitSummary = computed(() => {
  const map = new Map<string, { cargoType: string; bizType: string; count: number; revenue: number; cost: number; ton: number }>()
  for (const r of profitRows.value) {
    const key = r.cargoType
    const cur = map.get(key) ?? { cargoType: r.cargoType, bizType: bizTypeLabels[r.bizType], count: 0, revenue: 0, cost: 0, ton: 0 }
    cur.count++
    cur.revenue += r.revenue
    cur.cost += r.totalCost
    cur.ton += r.ton
    map.set(key, cur)
  }
  return [...map.values()].map(v => ({
    ...v,
    profit: v.revenue - v.cost,
    margin: Math.round((v.revenue - v.cost) / v.revenue * 100),
    costPerTon: v.ton ? Math.round(v.cost / v.ton) : 0,
  }))
})

const budgetRows = computed(() => {
  const raw = [
    { item: '装卸作业成本', itemCode: 'OPER', budget: 820, actual: 777, unit: '万元', dataSource: '工单归集' },
    { item: '人工成本', itemCode: 'LABOR', budget: 335, actual: 320, unit: '万元', dataSource: '班组薪酬' },
    { item: '能源成本', itemCode: 'ENERGY', budget: 300, actual: 285, unit: '万元', dataSource: 'IoT/抄表' },
    { item: '设备维修', itemCode: 'REPAIR', budget: 95, actual: 108, unit: '万元', dataSource: '维修工单' },
    { item: '外包/外协', itemCode: 'OUTSRC', budget: 88, actual: 92, unit: '万元', dataSource: '外包结算' },
  ]
  const lines = raw.map(r => {
    const rate = calcExecRate(r.actual, r.budget) ?? 0
    return { ...r, rate, status: rate > 100 ? 'over' as const : 'normal' as const, risk: calcRiskLevel(rate) }
  })
  const totalB = lines.reduce((s, r) => s + r.budget, 0)
  const totalA = lines.reduce((s, r) => s + r.actual, 0)
  const totalRate = calcExecRate(totalA, totalB) ?? 0
  return [...lines, { item: '合计', itemCode: 'TOTAL', budget: totalB, actual: totalA, unit: '万元', dataSource: '-', rate: totalRate, status: 'normal' as const, risk: calcRiskLevel(totalRate) as RiskLevel }]
})

function buildBizSubItemRisks(rows: OperationCostRow[]): RiskLine[] {
  const bizTypes = [...new Set(rows.map(r => r.bizType))]
  const items = [
    { code: 'LABOR', name: '人工成本', planKey: 'planLabor' as const, actualKey: 'laborCost' as const, source: '工单工时×费率' },
    { code: 'EQUIP', name: '设备成本', planKey: 'planEquip' as const, actualKey: 'equipCost' as const, source: '设备作业时长' },
    { code: 'ENERGY', name: '能源成本', planKey: 'planEnergy' as const, actualKey: 'energyCost' as const, source: '电表/IoT' },
    { code: 'OTHER', name: '其他/外包', planKey: 'planOther' as const, actualKey: 'otherCost' as const, source: '外包结算' },
  ]
  const lines: RiskLine[] = []
  for (const bt of bizTypes) {
    const subset = rows.filter(r => r.bizType === bt)
    for (const it of items) {
      const plan = subset.reduce((s, r) => s + r[it.planKey], 0)
      const actual = subset.reduce((s, r) => s + r[it.actualKey], 0)
      lines.push(enrichLine({
        id: `biz-${bt}-${it.code}`,
        bizType: bt,
        bizLabel: bizTypeLabels[bt],
        dim: 'operation',
        dimLabel: dimLabels.operation,
        itemCode: it.code,
        itemName: it.name,
        objectLabel: `${subset.length} 张作业单汇总`,
        plan,
        actual,
        dataSource: it.source,
        unit: '元',
        drillType: 'ticket',
      }))
    }
  }
  return lines
}

function buildTicketRisks(rows: OperationCostRow[]): RiskLine[] {
  return rows.map(r => enrichLine({
    id: `ticket-${r.no}`,
    bizType: r.bizType,
    bizLabel: bizTypeLabels[r.bizType],
    dim: 'ticket',
    dimLabel: dimLabels.ticket,
    itemCode: 'TOTAL',
    itemName: '作业总成本',
    objectLabel: r.ship,
    objectId: r.no,
    plan: r.budgetCost,
    actual: r.totalCost,
    dataSource: '工单+计量',
    unit: '元',
    drillType: 'ticket',
    overStandard: r.costPerTon > r.standardCostPerTon,
  }))
}

const equipmentCosts = computed(() => {
  const raw = [
    { device: '1号门机', type: '门式起重机', planEnergy: 17000, energyAmt: 18600, planRepair: 6000, repair: 8200, planDown: 8000, downtimeLoss: 12000, downtime: 3.2 },
    { device: '2号门机', type: '门式起重机', planEnergy: 16500, energyAmt: 17200, planRepair: 5500, repair: 6400, planDown: 5000, downtimeLoss: 6800, downtime: 1.8 },
    { device: '装船机', type: '装船机', planEnergy: 28000, energyAmt: 31000, planRepair: 9000, repair: 12000, planDown: 15000, downtimeLoss: 21200, downtime: 5.6 },
    { device: '输送带A', type: '皮带输送', planEnergy: 9000, energyAmt: 9500, planRepair: 2200, repair: 2800, planDown: 1200, downtimeLoss: 1900, downtime: 0.5 },
  ]
  return raw.map(d => {
    const plan = d.planEnergy + d.planRepair + d.planDown
    const actual = d.energyAmt + d.repair + d.downtimeLoss
    const rate = calcExecRate(actual, plan)
    return { ...d, plan, actual, total: actual, rate, risk: calcRiskLevel(rate) }
  })
})

const laborCosts = computed(() => {
  const raw = [
    { team: '甲班', members: 24, plan: 125000, baseSalary: 108000, overtime: 21600, outsource: 0 },
    { team: '乙班', members: 22, plan: 118000, baseSalary: 99000, overtime: 16200, outsource: 0 },
    { team: '丙班', members: 20, plan: 128000, baseSalary: 90000, overtime: 28800, outsource: 12000 },
    { team: '外包作业队', members: 15, plan: 72000, baseSalary: 0, overtime: 0, outsource: 75000 },
  ]
  return raw.map(t => {
    const actual = t.baseSalary + t.overtime + t.outsource
    const rate = calcExecRate(actual, t.plan)
    return { ...t, actual, total: actual, rate, risk: calcRiskLevel(rate) }
  })
})

const energyCosts = computed(() => {
  const raw = [
    { type: '工业用电', code: 'ENERGY_E', unit: 'kWh', consumption: 186400, unitPrice: 0.82, plan: 148000, amount: 152848, carbon: 93.2, source: 'IoT电表' },
    { type: '柴油', code: 'ENERGY_D', unit: '升', consumption: 12800, unitPrice: 8.2, plan: 98000, amount: 104960, carbon: 34.6, source: '加油记录' },
    { type: '岸电', code: 'SHORE', unit: 'kWh', consumption: 28600, unitPrice: 0.65, plan: 20000, amount: 18590, carbon: 14.3, source: '接电登记' },
    { type: '天然气', code: 'GAS', unit: '立方米', consumption: 1200, unitPrice: 4.2, plan: 4800, amount: 5040, carbon: 2.6, source: '抄表' },
  ]
  return raw.map(e => {
    const rate = calcExecRate(e.amount, e.plan)
    return { ...e, rate, risk: calcRiskLevel(rate), variance: calcVariance(e.amount, e.plan) }
  })
})

const allRiskLines = computed<RiskLine[]>(() => {
  const rows = filteredOperationCosts.value
  const equipLines: RiskLine[] = equipmentCosts.value.flatMap(d => [
    enrichLine({ id: `eq-${d.device}-E`, bizType: 'PORT', bizLabel: '全港', dim: 'equipment', dimLabel: dimLabels.equipment, itemCode: 'ENERGY_E', itemName: '设备能耗', objectLabel: d.device, plan: d.planEnergy, actual: d.energyAmt, dataSource: 'IoT', unit: '元', drillType: 'device' }),
    enrichLine({ id: `eq-${d.device}-R`, bizType: 'PORT', bizLabel: '全港', dim: 'equipment', dimLabel: dimLabels.equipment, itemCode: 'REPAIR', itemName: '维修备件', objectLabel: d.device, plan: d.planRepair, actual: d.repair, dataSource: '维修工单', unit: '元', drillType: 'device' }),
    enrichLine({ id: `eq-${d.device}-D`, bizType: 'PORT', bizLabel: '全港', dim: 'equipment', dimLabel: dimLabels.equipment, itemCode: 'DOWN', itemName: '停机损失', objectLabel: d.device, plan: d.planDown, actual: d.downtimeLoss, dataSource: '停机记录', unit: '元', drillType: 'device' }),
  ])
  const laborLines: RiskLine[] = laborCosts.value.map(t => enrichLine({
    id: `lb-${t.team}`, bizType: 'PORT', bizLabel: '全港', dim: 'labor', dimLabel: dimLabels.labor, itemCode: 'LABOR', itemName: '人工成本', objectLabel: t.team, plan: t.plan, actual: t.actual, dataSource: '班组薪酬', unit: '元', drillType: 'team',
  }))
  const energyLines: RiskLine[] = energyCosts.value.map(e => enrichLine({
    id: `en-${e.code}`, bizType: 'PORT', bizLabel: '全港', dim: 'energy', dimLabel: dimLabels.energy, itemCode: e.code, itemName: e.type, objectLabel: '本月', plan: e.plan, actual: e.amount, dataSource: e.source, unit: '元', drillType: 'energy',
  }))
  return [...buildBizSubItemRisks(rows), ...buildTicketRisks(rows), ...equipLines, ...laborLines, ...energyLines]
})

const filteredRiskLines = computed(() => {
  let list = allRiskLines.value
  if (bizFilter.value !== 'ALL') {
    list = list.filter(r => r.bizType === 'PORT' || r.bizType === bizFilter.value)
  }
  if (riskLevelFilter.value !== 'ALL') list = list.filter(r => r.risk === riskLevelFilter.value)
  return list.sort((a, b) => {
    const order: Record<RiskLevel, number> = { HIGH: 0, MEDIUM: 1, PENDING: 2, NORMAL: 3, LOW: 4 }
    return order[a.risk] - order[b.risk]
  })
})

const riskSummary = computed(() => ({
  high: allRiskLines.value.filter(r => r.risk === 'HIGH').length,
  medium: allRiskLines.value.filter(r => r.risk === 'MEDIUM').length,
  normal: allRiskLines.value.filter(r => r.risk === 'NORMAL').length,
  low: allRiskLines.value.filter(r => r.risk === 'LOW').length,
  pending: allRiskLines.value.filter(r => r.risk === 'PENDING').length,
}))

const riskDrillRows = computed(() => {
  if (!selectedRisk.value) return []
  const r = selectedRisk.value
  if (r.drillType === 'ticket' && r.dim === 'operation') {
    return filteredOperationCosts.value
      .filter(o => o.bizType === r.bizType)
      .map(o => ({
        label: o.ship,
        itemName: r.itemName,
        plan: getSubAmount(o, r.itemCode, 'plan'),
        actual: getSubAmount(o, r.itemCode, 'actual'),
        id: o.no,
        workOrderId: o.workOrderId,
      }))
  }
  if (r.drillType === 'ticket' && r.dim === 'ticket') {
    const o = demoOperationCosts.value.find(x => x.no === r.objectId)
    if (!o) return []
    return [
      { label: '人工', itemName: 'LABOR', plan: o.planLabor, actual: o.laborCost, id: o.no, workOrderId: o.workOrderId },
      { label: '设备', itemName: 'EQUIP', plan: o.planEquip, actual: o.equipCost, id: o.no, workOrderId: o.workOrderId },
      { label: '能源', itemName: 'ENERGY', plan: o.planEnergy, actual: o.energyCost, id: o.no, workOrderId: o.workOrderId },
      { label: '其他', itemName: 'OTHER', plan: o.planOther, actual: o.otherCost, id: o.no, workOrderId: o.workOrderId },
    ]
  }
  return []
})

const salesTargetLink = { monthTarget: 50000, monthDone: 43200, monthRevenue: 2723, monthCostBudget: 1638 }

const subItemNames: Record<string, string> = { LABOR: '人工', EQUIP: '设备', ENERGY: '能源', OTHER: '其他' }

const subItemFieldMap: Record<string, { plan: keyof OperationCostRow; actual: keyof OperationCostRow }> = {
  LABOR: { plan: 'planLabor', actual: 'laborCost' },
  EQUIP: { plan: 'planEquip', actual: 'equipCost' },
  ENERGY: { plan: 'planEnergy', actual: 'energyCost' },
  OTHER: { plan: 'planOther', actual: 'otherCost' },
}

function getSubAmount(row: OperationCostRow, code: string, kind: 'plan' | 'actual'): number {
  const f = subItemFieldMap[code]
  if (!f) return 0
  return Number(row[kind === 'plan' ? f.plan : f.actual])
}

function openProfitDetail(row: typeof profitRows.value[0]) {
  selectedRow.value = row
  profitDrawer.value = true
}

function goKpiTab(tab: string) {
  activeTab.value = tab
}

function syncToGm() {
  const g = demoGmStats.value
  sessionStorage.setItem('portops_gm_cost_sync', JSON.stringify({ at: Date.now(), margin: g.margin, revenueWan: g.revenueWan, profitWan: g.profitWan }))
  ElMessage.success(`已同步至 GM：营收 ${g.revenueWan} 万，毛利率 ${g.margin}%`)
  router.push('/cockpit/gm')
}

function openRiskDetail(row: RiskLine) {
  selectedRisk.value = row
  riskDrawer.value = true
}

function initRiskVarianceChart() {
  if (!riskVarianceRef.value) return
  riskVarianceChart?.dispose()
  riskVarianceChart = echarts.init(riskVarianceRef.value)
  const top = filteredRiskLines.value
    .filter(r => r.rate !== null && r.plan > 0)
    .slice(0, 8)
  riskVarianceChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['计划', '实际'], top: 4 },
    grid: { left: 52, right: 16, top: 44, bottom: 56 },
    xAxis: {
      type: 'category',
      data: top.map(r => `${r.itemName}\n${r.objectLabel}`),
      axisLabel: { fontSize: 9, interval: 0 },
    },
    yAxis: { type: 'value', name: '元', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
    series: [
      { name: '计划', type: 'bar', data: top.map(r => r.plan), itemStyle: { color: '#94a3b8', borderRadius: [3, 3, 0, 0] }, barMaxWidth: 22 },
      { name: '实际', type: 'bar', data: top.map(r => r.actual), itemStyle: { color: '#0ea5e9', borderRadius: [3, 3, 0, 0] }, barMaxWidth: 22 },
    ],
  })
}

function initCostBreakdownChart() {
  if (!costBreakdownRef.value) return
  costBreakdownChart?.dispose()
  costBreakdownChart = echarts.init(costBreakdownRef.value)
  costBreakdownChart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c}万元 ({d}%)' },
    legend: { bottom: 4, textStyle: { fontSize: 11 } },
    series: [{
      type: 'pie',
      radius: ['40%', '65%'],
      center: ['50%', '44%'],
      label: { show: false },
      data: [
        { name: '装卸作业', value: 777, itemStyle: { color: '#0ea5e9' } },
        { name: '人工成本', value: 320, itemStyle: { color: '#10b981' } },
        { name: '能源成本', value: 285, itemStyle: { color: '#f59e0b' } },
        { name: '设备维修', value: 108, itemStyle: { color: '#6366f1' } },
        { name: '外包外协', value: 92, itemStyle: { color: '#94a3b8' } },
      ],
    }],
  })
}

function initEnergyTrendChart() {
  if (!energyTrendRef.value) return
  energyTrendChart?.dispose()
  energyTrendChart = echarts.init(energyTrendRef.value)
  const days = ['05-19', '05-20', '05-21', '05-22', '05-23', '05-24', '05-25']
  energyTrendChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['用电(百kWh)', '用油(百升)', '碳排放(tCO₂)'], top: 4 },
    grid: { left: 48, right: 16, top: 44, bottom: 36 },
    xAxis: { type: 'category', data: days, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
    series: [
      { name: '用电(百kWh)', type: 'bar', data: [248, 262, 218, 285, 278, 270, 186], barMaxWidth: 24, itemStyle: { color: '#0ea5e9', borderRadius: [3, 3, 0, 0] } },
      { name: '用油(百升)', type: 'bar', data: [168, 175, 148, 195, 188, 185, 128], barMaxWidth: 24, itemStyle: { color: '#f59e0b', borderRadius: [3, 3, 0, 0] } },
      { name: '碳排放(tCO₂)', type: 'line', data: [158, 167, 136, 181, 174, 170, 124], smooth: true, lineStyle: { color: '#94a3b8', width: 2 }, itemStyle: { color: '#94a3b8' } },
    ],
  })
}

function initProfitCompareChart() {
  if (!profitCompareRef.value) return
  profitCompareChart?.dispose()
  profitCompareChart = echarts.init(profitCompareRef.value)
  const ships = profitRows.value.map(r => r.ship)
  profitCompareChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['营收', '成本', '毛利'], top: 4 },
    grid: { left: 52, right: 16, top: 44, bottom: 36 },
    xAxis: { type: 'category', data: ships, axisLabel: { fontSize: 10, rotate: ships.length > 4 ? 20 : 0 } },
    yAxis: { type: 'value', name: '万元', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
    series: [
      { name: '营收', type: 'bar', data: profitRows.value.map(r => +(r.revenue / 10000).toFixed(1)), itemStyle: { color: '#0ea5e9', borderRadius: [3, 3, 0, 0] }, barMaxWidth: 28 },
      { name: '成本', type: 'bar', data: profitRows.value.map(r => +(r.totalCost / 10000).toFixed(1)), itemStyle: { color: '#ef4444', borderRadius: [3, 3, 0, 0] }, barMaxWidth: 28 },
      { name: '毛利', type: 'line', data: profitRows.value.map(r => +((r.revenue - r.totalCost) / 10000).toFixed(1)), smooth: true, lineStyle: { color: '#10b981', width: 2 }, itemStyle: { color: '#10b981' } },
    ],
  })
}

function initBudgetCompareChart() {
  if (!budgetCompareRef.value) return
  budgetCompareChart?.dispose()
  budgetCompareChart = echarts.init(budgetCompareRef.value)
  const rows = budgetRows.value.filter(b => b.item !== '合计')
  const items = rows.map(b => b.item)
  budgetCompareChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['预算', '实际'], top: 4 },
    grid: { left: 52, right: 16, top: 44, bottom: 48 },
    xAxis: { type: 'category', data: items, axisLabel: { fontSize: 10, rotate: 15 } },
    yAxis: { type: 'value', name: '万元', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
    series: [
      { name: '预算', type: 'bar', data: rows.map(b => b.budget), itemStyle: { color: '#94a3b8', borderRadius: [3, 3, 0, 0] }, barMaxWidth: 24 },
      { name: '实际', type: 'bar', data: rows.map(b => b.actual), itemStyle: { color: '#0ea5e9', borderRadius: [3, 3, 0, 0] }, barMaxWidth: 24 },
    ],
  })
}

function resizeCharts() {
  costBreakdownChart?.resize()
  energyTrendChart?.resize()
  profitCompareChart?.resize()
  budgetCompareChart?.resize()
  riskVarianceChart?.resize()
}

watch([activeTab, bizFilter, riskLevelFilter], async () => {
  await nextTick()
  if (activeTab.value === 'profit') initProfitCompareChart()
  if (activeTab.value === 'budget') initBudgetCompareChart()
  if (activeTab.value === 'risk') initRiskVarianceChart()
})

onMounted(() => {
  initCostBreakdownChart()
  initEnergyTrendChart()
  initRiskVarianceChart()
  window.addEventListener('resize', resizeCharts)
})

onUnmounted(() => {
  costBreakdownChart?.dispose()
  energyTrendChart?.dispose()
  profitCompareChart?.dispose()
  budgetCompareChart?.dispose()
  riskVarianceChart?.dispose()
  window.removeEventListener('resize', resizeCharts)
})
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2 class="page-title">成本分析</h2>
        <p class="page-desc">按业务类型与成本子项对比计划与实际，识别偏差风险并下钻至工单、设备与能源明细</p>
      </div>
      <div class="header-actions">
        <el-button size="small" plain @click="router.push('/cost/items')">成本科目</el-button>
        <el-button size="small" plain @click="router.push('/sales/targets')">销售目标</el-button>
        <el-button size="small" plain @click="router.push('/billing/auto-charge')">自动计费</el-button>
        <el-button size="small" type="primary" plain @click="router.push('/cockpit/gm')">GM驾驶舱</el-button>
      </div>
    </div>

    <el-alert
      v-if="queryShip || queryCustomer"
      type="info"
      :closable="true"
      show-icon
      style="margin-bottom:8px"
      :title="queryShip ? `已定位船舶：${queryShip}` : `已定位客户：${queryCustomer}`"
    />

    <div class="alert-row">
      <el-alert
        v-for="(a, i) in alerts"
        :key="i"
        :title="a.text"
        :type="a.level === 'error' ? 'error' : a.level === 'warning' ? 'warning' : 'info'"
        :closable="false"
        show-icon
        style="margin-bottom:6px"
      />
    </div>

    <div class="filter-bar">
      <span class="filter-label">业务类型</span>
      <el-radio-group v-model="bizFilter" size="small">
        <el-radio-button value="ALL">全部</el-radio-button>
        <el-radio-button value="BULK">散杂货</el-radio-button>
        <el-radio-button value="CONTAINER">集装箱</el-radio-button>
        <el-radio-button value="TRANSIT">中转库</el-radio-button>
        <el-radio-button value="WASTE">废土外运</el-radio-button>
      </el-radio-group>
      <span class="filter-label" style="margin-left:12px">风险等级</span>
      <el-radio-group v-model="riskLevelFilter" size="small">
        <el-radio-button value="ALL">全部</el-radio-button>
        <el-radio-button value="HIGH">高</el-radio-button>
        <el-radio-button value="MEDIUM">中</el-radio-button>
        <el-radio-button value="NORMAL">正常</el-radio-button>
      </el-radio-group>
      <span class="filter-hint">子项计划/实际/偏差联动；设备与能源为全港口径</span>
    </div>

    <div class="kpi-row">
      <div
        v-for="k in kpis"
        :key="k.label"
        class="kpi-card clickable"
        @click="goKpiTab(k.tab)"
      >
        <div class="kpi-val" :style="{ color: k.color }">{{ k.value }}<span class="kpi-unit">{{ k.unit }}</span></div>
        <div class="kpi-lbl">{{ k.label }}</div>
      </div>
    </div>

    <div class="target-banner">
      <span>本月销售目标：<b>{{ salesTargetLink.monthTarget.toLocaleString() }} 吨</b></span>
      <span>已完成：<b style="color:#0ea5e9">{{ salesTargetLink.monthDone.toLocaleString() }} 吨</b>（{{ Math.round(salesTargetLink.monthDone / salesTargetLink.monthTarget * 100) }}%）</span>
      <span>营收预算：<b>{{ salesTargetLink.monthRevenue }} 万元</b></span>
      <span>成本预算：<b style="color:#ef4444">{{ salesTargetLink.monthCostBudget }} 万元</b> · 实际 {{ budgetRows.find(b => b.item === '合计')?.actual }} 万 · 高风险 <b style="color:#ef4444">{{ riskSummary.high }}</b> 项</span>
      <el-button size="small" link type="primary" @click="router.push('/sales/targets')">查看目标分解 →</el-button>
    </div>

    <div class="top-charts">
      <div class="chart-card">
        <div class="chart-title">成本结构</div>
        <div ref="costBreakdownRef" style="height: 220px" />
      </div>
      <div class="chart-card wide">
        <div class="chart-title">能源消耗与碳排放趋势（近7天）</div>
        <div ref="energyTrendRef" style="height: 220px" />
      </div>
    </div>

    <div class="table-card">
      <el-tabs v-model="activeTab">

        <el-tab-pane name="risk">
          <template #label>
            <span>成本风险</span>
            <el-badge v-if="riskSummary.high" :value="riskSummary.high" class="tab-badge" />
          </template>
          <div class="profit-hint">
            按<strong>业务类型 × 成本子项</strong>对比计划与实际；执行率 &gt;110% 为高风险，100–110% 为中风险。点击行下钻单票/设备/班组明细。
          </div>
          <div class="risk-summary-row">
            <div class="risk-stat high" @click="riskLevelFilter = 'HIGH'">
              <b>{{ riskSummary.high }}</b><span>高风险</span>
            </div>
            <div class="risk-stat medium" @click="riskLevelFilter = 'MEDIUM'">
              <b>{{ riskSummary.medium }}</b><span>中风险</span>
            </div>
            <div class="risk-stat normal" @click="riskLevelFilter = 'NORMAL'">
              <b>{{ riskSummary.normal }}</b><span>正常</span>
            </div>
            <div class="risk-stat low">
              <b>{{ riskSummary.low }}</b><span>节余</span>
            </div>
            <div class="risk-stat pending">
              <b>{{ riskSummary.pending }}</b><span>待归集</span>
            </div>
          </div>
          <div ref="riskVarianceRef" class="tab-chart" />
          <el-table :data="filteredRiskLines" stripe size="small" max-height="360" @row-click="openRiskDetail">
            <el-table-column prop="bizLabel" label="业务" width="78" />
            <el-table-column prop="dimLabel" label="维度" width="78" />
            <el-table-column prop="itemName" label="成本子项" width="95" />
            <el-table-column prop="objectLabel" label="归集对象" min-width="110" show-overflow-tooltip />
            <el-table-column label="计划(元)" width="95">
              <template #default="{ row }">{{ row.plan.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column label="实际(元)" width="95">
              <template #default="{ row }">
                <span :class="row.variance > 0 ? 'num-cost' : ''">{{ row.actual.toLocaleString() }}</span>
              </template>
            </el-table-column>
            <el-table-column label="偏差(元)" width="90">
              <template #default="{ row }">
                <span :style="{ color: row.variance > 0 ? '#ef4444' : '#10b981', fontWeight: 600 }">
                  {{ row.variance > 0 ? '+' : '' }}{{ row.variance.toLocaleString() }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="执行率" width="82">
              <template #default="{ row }">
                <span v-if="row.rate !== null">{{ row.rate }}%</span>
                <span v-else class="text-muted">—</span>
              </template>
            </el-table-column>
            <el-table-column prop="dataSource" label="数据来源" width="95" show-overflow-tooltip />
            <el-table-column label="风险" width="82" fixed="right">
              <template #default="{ row }">
                <el-tag :type="riskTagType(row.risk)" size="small">{{ riskLevelLabel(row.risk) }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="单票毛利核算" name="profit">
          <div class="profit-hint">
            收入来自合同/自动计费，成本来自工单归集（人工+设备+能源+其他）。点击行可穿透工单、计量与结算。
          </div>
          <div ref="profitCompareRef" class="tab-chart" />
          <el-table :data="profitRows" stripe size="small" @row-click="(row: typeof profitRows.value[0]) => openProfitDetail(row)">
            <el-table-column prop="no" label="成本单号" width="140" />
            <el-table-column prop="ship" label="船名/对象" width="95" />
            <el-table-column prop="customer" label="客户" width="90" show-overflow-tooltip />
            <el-table-column label="业务" width="80">
              <template #default="{ row }">
                <el-tag size="small" effect="plain">{{ bizTypeLabels[row.bizType as BizType] }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="合同单价" width="105">
              <template #default="{ row }">
                {{ row.contractRate }} {{ row.bizType === 'CONTAINER' ? '元/箱' : '元/吨' }}
              </template>
            </el-table-column>
            <el-table-column label="作业量" width="95">
              <template #default="{ row }">
                {{ row.ton.toLocaleString() }}{{ row.bizType === 'CONTAINER' ? ' TEU' : ' 吨' }}
              </template>
            </el-table-column>
            <el-table-column label="营收(元)" width="105">
              <template #default="{ row }">
                <span class="num-revenue">{{ row.revenue.toLocaleString() }}</span>
              </template>
            </el-table-column>
            <el-table-column label="成本(元)" width="105">
              <template #default="{ row }">
                <span class="num-cost">{{ row.totalCost.toLocaleString() }}</span>
              </template>
            </el-table-column>
            <el-table-column label="毛利" width="100">
              <template #default="{ row }">
                <span :class="row.grossProfit > 0 ? 'num-profit' : 'num-loss'">
                  {{ row.grossProfit > 0 ? '+' : '' }}{{ row.grossProfit.toLocaleString() }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="毛利率" width="82">
              <template #default="{ row }">
                <el-tag :type="row.grossMargin >= 30 ? 'success' : row.grossMargin >= 20 ? 'warning' : 'danger'" size="small">
                  {{ row.grossMargin }}%
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="单吨/箱毛利" width="95">
              <template #default="{ row }">
                <span class="num-unit">{{ row.profitPerUnit }}</span>
              </template>
            </el-table-column>
            <el-table-column label="结算" width="72">
              <template #default="{ row }">
                <el-tag :type="row.settleStatus === '已结算' ? 'success' : 'warning'" size="small">{{ row.settleStatus }}</el-tag>
              </template>
            </el-table-column>
          </el-table>

          <div class="profit-summary">
            <span>合计营收：<b class="c-revenue">¥ {{ profitRows.reduce((s,r)=>s+r.revenue,0).toLocaleString() }}</b></span>
            <span>合计成本：<b class="c-cost">¥ {{ profitRows.reduce((s,r)=>s+r.totalCost,0).toLocaleString() }}</b></span>
            <span>合计毛利：<b class="c-profit">¥ {{ profitRows.reduce((s,r)=>s+r.grossProfit,0).toLocaleString() }}</b></span>
            <span>综合毛利率：
              <b class="c-margin">
                {{ profitRows.length ? Math.round(profitRows.reduce((s,r)=>s+r.grossProfit,0)/profitRows.reduce((s,r)=>s+r.revenue,0)*100) : 0 }}%
              </b>
            </span>
            <el-button size="small" type="primary" plain style="margin-left:auto" @click="syncToGm">同步至GM驾驶舱 →</el-button>
          </div>
        </el-tab-pane>

        <el-tab-pane label="货种利润分析" name="cargo">
          <el-table :data="cargoProfitSummary" stripe size="small">
            <el-table-column prop="cargoType" label="货种" width="100" />
            <el-table-column prop="bizType" label="业务类型" width="90" />
            <el-table-column prop="count" label="作业单数" width="85" />
            <el-table-column label="营收(元)" width="115">
              <template #default="{ row }"><span class="num-revenue">{{ row.revenue.toLocaleString() }}</span></template>
            </el-table-column>
            <el-table-column label="成本(元)" width="115">
              <template #default="{ row }"><span class="num-cost">{{ row.cost.toLocaleString() }}</span></template>
            </el-table-column>
            <el-table-column label="毛利(元)" width="115">
              <template #default="{ row }"><span class="num-profit">{{ row.profit.toLocaleString() }}</span></template>
            </el-table-column>
            <el-table-column label="毛利率" width="90">
              <template #default="{ row }">
                <el-tag :type="row.margin >= 30 ? 'success' : row.margin >= 20 ? 'warning' : 'danger'" size="small">{{ row.margin }}%</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="单吨/箱成本" width="110">
              <template #default="{ row }">{{ row.costPerTon }}</template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="预算对标" name="budget">
          <div class="profit-hint">
            月度成本预算按<strong>成本科目子项</strong>分解，与销售目标联动；偏差与风险规则与「成本风险」Tab 一致。
          </div>
          <div ref="budgetCompareRef" class="tab-chart" />
          <el-table :data="budgetRows" stripe size="small">
            <el-table-column prop="itemCode" label="科目编码" width="90" />
            <el-table-column prop="item" label="成本子项" width="120" />
            <el-table-column label="预算" width="95">
              <template #default="{ row }">{{ row.budget }} {{ row.unit }}</template>
            </el-table-column>
            <el-table-column label="实际" width="95">
              <template #default="{ row }">
                <span :style="{ color: row.status === 'over' ? '#ef4444' : '#303133', fontWeight: row.status === 'over' ? 700 : 400 }">
                  {{ row.actual }} {{ row.unit }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="偏差" width="85">
              <template #default="{ row }">
                <span v-if="row.item !== '合计'" :style="{ color: row.actual - row.budget > 0 ? '#ef4444' : '#10b981' }">
                  {{ row.actual - row.budget > 0 ? '+' : '' }}{{ row.actual - row.budget }}
                </span>
                <span v-else>—</span>
              </template>
            </el-table-column>
            <el-table-column label="执行率" width="88">
              <template #default="{ row }">
                <el-tag :type="row.rate <= 100 ? 'success' : 'danger'" size="small">{{ row.rate }}%</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="dataSource" label="数据来源" width="100" />
            <el-table-column label="风险" width="82">
              <template #default="{ row }">
                <el-tag :type="riskTagType(row.risk)" size="small">{{ riskLevelLabel(row.risk) }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="作业成本" name="operation">
          <div class="profit-hint">每张作业单按人工/设备/能源/其他子项归集，展示计划、实际与偏差（元）。</div>
          <el-table :data="filteredOperationCosts" stripe size="small">
            <el-table-column type="expand" width="40">
              <template #default="{ row }">
                <div class="expand-subitems">
                  <div v-for="code in ['LABOR','EQUIP','ENERGY','OTHER']" :key="code" class="subitem-row">
                    <span class="sub-name">{{ subItemNames[code] }}</span>
                    <span>计划 ¥{{ getSubAmount(row, code, 'plan').toLocaleString() }}</span>
                    <span>实际 ¥{{ getSubAmount(row, code, 'actual').toLocaleString() }}</span>
                    <span :class="getSubAmount(row, code, 'actual') - getSubAmount(row, code, 'plan') > 0 ? 'num-cost' : 'num-profit'">
                      偏差 {{ getSubAmount(row, code, 'actual') - getSubAmount(row, code, 'plan') > 0 ? '+' : '' }}{{ (getSubAmount(row, code, 'actual') - getSubAmount(row, code, 'plan')).toLocaleString() }}
                    </span>
                    <el-tag v-if="calcExecRate(getSubAmount(row, code, 'actual'), getSubAmount(row, code, 'plan'))" :type="riskTagType(calcRiskLevel(calcExecRate(getSubAmount(row, code, 'actual'), getSubAmount(row, code, 'plan'))!))" size="small">
                      {{ riskLevelLabel(calcRiskLevel(calcExecRate(getSubAmount(row, code, 'actual'), getSubAmount(row, code, 'plan'))!)) }}
                    </el-tag>
                  </div>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="no" label="成本单号" width="140" />
            <el-table-column prop="workOrderId" label="工单号" width="130">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click.stop="router.push(workOrderPath(row.workOrderId))">{{ row.workOrderId }}</el-button>
              </template>
            </el-table-column>
            <el-table-column prop="ship" label="船名" width="95" />
            <el-table-column prop="cargoType" label="货种" width="80" />
            <el-table-column label="总成本(元)" width="105">
              <template #default="{ row }">{{ row.totalCost.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column label="预算(元)" width="100">
              <template #default="{ row }">{{ row.budgetCost.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column label="人工" width="85">
              <template #default="{ row }">{{ row.laborCost.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column label="设备" width="85">
              <template #default="{ row }">{{ row.equipCost.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column label="能源" width="85">
              <template #default="{ row }">{{ row.energyCost.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column label="作业量" width="95">
              <template #default="{ row }">
                {{ row.ton.toLocaleString() }}{{ row.bizType === 'CONTAINER' ? ' TEU' : ' 吨' }}
              </template>
            </el-table-column>
            <el-table-column label="单吨成本" width="100">
              <template #default="{ row }">
                <span :style="{ fontWeight: 700, color: row.costPerTon > row.standardCostPerTon ? '#ef4444' : '#10b981' }">
                  {{ row.costPerTon }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="标准" width="70">
              <template #default="{ row }">{{ row.standardCostPerTon }}</template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="设备成本" name="equipment">
          <el-table :data="equipmentCosts" stripe size="small">
            <el-table-column prop="device" label="设备" width="100" />
            <el-table-column prop="type" label="类型" width="100" />
            <el-table-column label="计划(元)" width="95">
              <template #default="{ row }">{{ row.plan.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column label="实际(元)" width="95">
              <template #default="{ row }">{{ row.actual.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column label="执行率" width="82">
              <template #default="{ row }"><el-tag :type="row.rate && row.rate <= 100 ? 'success' : 'danger'" size="small">{{ row.rate }}%</el-tag></template>
            </el-table-column>
            <el-table-column label="风险" width="82">
              <template #default="{ row }"><el-tag :type="riskTagType(row.risk)" size="small">{{ riskLevelLabel(row.risk) }}</el-tag></template>
            </el-table-column>
            <el-table-column label="能耗/维修/停机" min-width="200">
              <template #default="{ row }">
                <span class="text-muted">能 {{ row.energyAmt }} · 修 {{ row.repair }} · 停 {{ row.downtimeLoss }}</span>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="人工成本" name="labor">
          <el-table :data="laborCosts" stripe size="small">
            <el-table-column prop="team" label="班组" width="110" />
            <el-table-column prop="members" label="人数" width="70" />
            <el-table-column label="计划(元)" width="95">
              <template #default="{ row }">{{ row.plan.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column label="实际(元)" width="95">
              <template #default="{ row }">{{ row.actual.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column label="偏差(元)" width="90">
              <template #default="{ row }">
                <span :style="{ color: row.actual - row.plan > 0 ? '#ef4444' : '#10b981' }">
                  {{ row.actual - row.plan > 0 ? '+' : '' }}{{ (row.actual - row.plan).toLocaleString() }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="执行率" width="82">
              <template #default="{ row }"><el-tag :type="row.rate && row.rate <= 100 ? 'success' : 'danger'" size="small">{{ row.rate }}%</el-tag></template>
            </el-table-column>
            <el-table-column label="风险" width="82">
              <template #default="{ row }"><el-tag :type="riskTagType(row.risk)" size="small">{{ riskLevelLabel(row.risk) }}</el-tag></template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="能源成本" name="energy">
          <el-table :data="energyCosts" stripe size="small">
            <el-table-column prop="type" label="能源子项" width="100" />
            <el-table-column prop="code" label="编码" width="88" />
            <el-table-column label="消耗量" width="100">
              <template #default="{ row }">{{ row.consumption.toLocaleString() }} {{ row.unit }}</template>
            </el-table-column>
            <el-table-column label="计划(元)" width="95">
              <template #default="{ row }">{{ row.plan.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column label="实际(元)" width="95">
              <template #default="{ row }">{{ row.amount.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column label="偏差(元)" width="90">
              <template #default="{ row }">
                <span :style="{ color: row.variance > 0 ? '#ef4444' : '#10b981' }">{{ row.variance > 0 ? '+' : '' }}{{ row.variance.toLocaleString() }}</span>
              </template>
            </el-table-column>
            <el-table-column label="执行率" width="82">
              <template #default="{ row }"><el-tag :type="row.rate && row.rate <= 100 ? 'success' : 'danger'" size="small">{{ row.rate }}%</el-tag></template>
            </el-table-column>
            <el-table-column label="风险" width="82">
              <template #default="{ row }"><el-tag :type="riskTagType(row.risk)" size="small">{{ riskLevelLabel(row.risk) }}</el-tag></template>
            </el-table-column>
            <el-table-column prop="source" label="来源" width="88" />
            <el-table-column label="碳排放(tCO₂)" prop="carbon" width="110" />
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </div>

    <el-drawer v-model="riskDrawer" title="成本子项下钻" size="440px" direction="rtl">
      <template v-if="selectedRisk">
        <div class="drawer-section">
          <div class="drawer-title">{{ selectedRisk.itemName }} · {{ selectedRisk.objectLabel }}</div>
          <div class="drawer-meta">{{ selectedRisk.bizLabel }} · {{ selectedRisk.dimLabel }} · {{ selectedRisk.dataSource }}</div>
        </div>
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="科目编码">{{ selectedRisk.itemCode }}</el-descriptions-item>
          <el-descriptions-item label="风险">
            <el-tag :type="riskTagType(selectedRisk.risk)" size="small">{{ riskLevelLabel(selectedRisk.risk) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="计划">¥{{ selectedRisk.plan.toLocaleString() }}</el-descriptions-item>
          <el-descriptions-item label="实际">¥{{ selectedRisk.actual.toLocaleString() }}</el-descriptions-item>
          <el-descriptions-item label="偏差">
            <span :style="{ color: selectedRisk.variance > 0 ? '#ef4444' : '#10b981', fontWeight: 600 }">
              {{ selectedRisk.variance > 0 ? '+' : '' }}{{ selectedRisk.variance.toLocaleString() }}
            </span>
          </el-descriptions-item>
          <el-descriptions-item label="执行率">{{ selectedRisk.rate !== null ? `${selectedRisk.rate}%` : '待归集' }}</el-descriptions-item>
        </el-descriptions>
        <div v-if="riskDrillRows.length" class="drill-table-wrap">
          <div class="card-title" style="margin:14px 0 8px">明细拆解</div>
          <el-table :data="riskDrillRows" size="small" stripe>
            <el-table-column prop="label" label="对象" width="100" />
            <el-table-column label="计划(元)" width="95">
              <template #default="{ row }">{{ row.plan.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column label="实际(元)" width="95">
              <template #default="{ row }">{{ row.actual.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column label="操作" width="90">
              <template #default="{ row }">
                <el-button v-if="row.workOrderId" link type="primary" size="small" @click="router.push(workOrderPath(row.workOrderId))">{{ row.workOrderId }}</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
        <div class="drawer-actions" style="margin-top:16px">
          <el-button size="small" @click="router.push('/cost/items')">成本科目</el-button>
          <el-button size="small" @click="router.push('/dispatch/plan')">调度计划</el-button>
          <el-button size="small" type="primary" @click="activeTab = 'operation'; riskDrawer = false">作业成本</el-button>
        </div>
      </template>
    </el-drawer>

    <el-drawer v-model="profitDrawer" title="单票成本穿透" size="420px" direction="rtl">
      <template v-if="selectedRow">
        <div class="drawer-section">
          <div class="drawer-title">{{ selectedRow.ship }} · {{ selectedRow.cargoType }}</div>
          <div class="drawer-meta">客户 {{ selectedRow.customer }} · {{ selectedRow.berth }}</div>
        </div>
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="成本单号">{{ selectedRow.no }}</el-descriptions-item>
          <el-descriptions-item label="工单号">{{ selectedRow.workOrderId }}</el-descriptions-item>
          <el-descriptions-item label="调度计划">{{ selectedRow.planId }}</el-descriptions-item>
          <el-descriptions-item label="计费单号">{{ selectedRow.chargeNo }}</el-descriptions-item>
        </el-descriptions>
        <div class="drawer-cost-grid">
          <div><span>人工</span><b>¥{{ selectedRow.laborCost.toLocaleString() }}</b></div>
          <div><span>设备</span><b>¥{{ selectedRow.equipCost.toLocaleString() }}</b></div>
          <div><span>能源</span><b>¥{{ selectedRow.energyCost.toLocaleString() }}</b></div>
          <div><span>其他</span><b>¥{{ selectedRow.otherCost.toLocaleString() }}</b></div>
        </div>
        <div class="drawer-profit-line">
          <span>营收 <b class="c-revenue">¥{{ selectedRow.revenue.toLocaleString() }}</b></span>
          <span>成本 <b class="c-cost">¥{{ selectedRow.totalCost.toLocaleString() }}</b></span>
          <span>毛利 <b class="c-profit">¥{{ (selectedRow.revenue - selectedRow.totalCost).toLocaleString() }}</b></span>
        </div>
        <div class="drawer-actions">
          <el-button size="small" @click="router.push(workOrderPath(selectedRow?.workOrderId, selectedRow?.ship))">作业工单</el-button>
          <el-button size="small" @click="router.push('/dispatch/plan')">调度计划</el-button>
          <el-button size="small" @click="router.push('/billing/auto-charge')">自动计费</el-button>
          <el-button size="small" @click="router.push(`/billing/settlement?customer=${encodeURIComponent(selectedRow.customer)}`)">财务结算</el-button>
          <el-button size="small" type="primary" @click="router.push('/cost/analysis?tab=risk')">成本风险</el-button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
.page-title { font-size: 17px; font-weight: 700; color: #1e293b; margin: 0 0 4px; }
.page-desc { font-size: 12px; color: #64748b; margin: 0; }
.header-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.filter-bar { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; padding: 10px 14px; background: #fff; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
.filter-label { font-size: 13px; color: #475569; font-weight: 500; }
.filter-hint { font-size: 11px; color: #94a3b8; margin-left: auto; }
.kpi-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin-bottom: 12px; }
.kpi-card { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.kpi-card.clickable { cursor: pointer; transition: box-shadow 0.15s; }
.kpi-card.clickable:hover { box-shadow: 0 4px 12px rgba(14,165,233,0.15); }
.kpi-val { font-size: 20px; font-weight: 700; }
.kpi-unit { font-size: 11px; font-weight: 400; margin-left: 2px; opacity: 0.7; }
.kpi-lbl { font-size: 12px; color: #909399; margin-top: 4px; }
.target-banner {
  display: flex; align-items: center; flex-wrap: wrap; gap: 16px;
  padding: 10px 14px; margin-bottom: 12px;
  background: linear-gradient(90deg, #f0f9ff, #fff);
  border: 1px solid #bae6fd; border-radius: 8px; font-size: 13px; color: #475569;
}
.target-banner b { color: #1e293b; }
.top-charts { display: flex; gap: 14px; margin-bottom: 14px; }
.chart-card { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); flex: 1; }
.chart-card.wide { flex: 2; }
.chart-title { font-size: 14px; font-weight: 600; color: #303133; margin-bottom: 8px; }
.table-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.tab-chart { height: 200px; margin-bottom: 12px; }
.profit-hint { font-size: 12px; color: #64748b; background: #f0f9ff; border-left: 3px solid #0ea5e9; padding: 8px 12px; border-radius: 4px; margin-bottom: 12px; }
.profit-summary { display: flex; align-items: center; flex-wrap: wrap; gap: 20px; margin-top: 12px; padding: 10px 14px; background: #f8fafc; border-radius: 6px; font-size: 13px; color: #475569; }
.profit-summary b { font-size: 14px; }
.num-revenue { color: #0ea5e9; font-weight: 600; }
.num-cost { color: #ef4444; }
.num-profit { color: #10b981; font-weight: 700; }
.num-loss { color: #ef4444; font-weight: 700; }
.num-unit { color: #6366f1; font-weight: 600; }
.c-revenue { color: #0ea5e9; }
.c-cost { color: #ef4444; }
.c-profit { color: #10b981; }
.c-margin { color: #6366f1; }
:deep(.el-table__row) { cursor: pointer; }
.drawer-section { margin-bottom: 12px; }
.drawer-title { font-size: 16px; font-weight: 700; color: #1e293b; }
.drawer-meta { font-size: 12px; color: #64748b; margin-top: 4px; }
.drawer-cost-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 14px 0; }
.drawer-cost-grid div { background: #f8fafc; padding: 10px; border-radius: 6px; font-size: 12px; color: #64748b; }
.drawer-cost-grid b { display: block; font-size: 15px; color: #1e293b; margin-top: 4px; }
.drawer-profit-line { display: flex; flex-direction: column; gap: 8px; padding: 12px; background: #f0f9ff; border-radius: 6px; font-size: 13px; margin-bottom: 14px; }
.drawer-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.text-muted { font-size: 12px; color: #94a3b8; }
.tab-badge { margin-left: 6px; vertical-align: middle; }
.risk-summary-row { display: flex; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
.risk-stat {
  flex: 1; min-width: 88px; padding: 10px 14px; border-radius: 8px; text-align: center; cursor: pointer;
  background: #f8fafc; border: 1px solid #e2e8f0;
}
.risk-stat b { display: block; font-size: 20px; font-weight: 700; }
.risk-stat span { font-size: 11px; color: #64748b; }
.risk-stat.high { border-color: #fecaca; background: #fef2f2; }
.risk-stat.high b { color: #ef4444; }
.risk-stat.medium { border-color: #fde68a; background: #fffbeb; }
.risk-stat.medium b { color: #f59e0b; }
.risk-stat.normal b { color: #10b981; }
.risk-stat.low b { color: #0ea5e9; }
.risk-stat.pending b { color: #94a3b8; }
.expand-subitems { padding: 8px 24px 12px 48px; }
.subitem-row {
  display: flex; align-items: center; gap: 16px; padding: 6px 0; font-size: 12px; color: #475569;
  border-bottom: 1px dashed #e2e8f0;
}
.subitem-row:last-child { border-bottom: none; }
.sub-name { font-weight: 600; color: #1e293b; min-width: 48px; }
</style>

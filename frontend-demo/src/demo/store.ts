import { ref, computed } from 'vue'

export type KanbanStage = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
export type BizType = 'BULK' | 'CONTAINER' | 'TRANSIT' | 'WASTE'
export type Urgency = 'normal' | 'warning' | 'urgent'

export interface DemoOrder {
  id: string
  orderNo: string
  shipName: string
  flag: string
  cargo: string
  cargoTon: number
  customer: string
  stage: KanbanStage
  stageHours: number
  urgency: Urgency
  workOrderNo?: string
  planId?: string
  costNo?: string
  chargeNo?: string
  bizType?: BizType
}

export interface DemoWorkOrder {
  id: string
  no: string
  planNo: string
  orderNo: string
  type: string
  ship: string
  berth: string
  yard: string
  cargoType: string
  team: string
  plannedTon: number
  actualTon: number
  status: string
  startAt: string
  endAt: string
}

export interface DemoMeasurement {
  no: string
  workOrderNo: string
  customer: string
  cargoType: string
  netTon: number
  settlementFlag: boolean
  status: string
}

export interface DemoCharge {
  no: string
  orderNo: string
  workOrderNo: string
  customer: string
  amount: number
  total: number
  status: string
}

export interface DemoSettlement {
  id: string
  no: string
  orderNo: string
  customer: string
  period: string
  totalAmount: number
  taxAmount: number
  payable: number
  status: string
  createdAt: string
  confirmedAt: string
}

export interface DemoOperationCost {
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

/** 构建工单页跳转路径（P0） */
export function workOrderPath(no?: string, ship?: string): string {
  const q = new URLSearchParams()
  if (no) q.set('no', no)
  if (ship) q.set('ship', ship)
  const s = q.toString()
  return `/operation/plan${s ? `?${s}` : ''}`
}

// ── 业务主数据（与看板、工单、成本、计费同源）────────────────
export const demoOrders = ref<DemoOrder[]>([
  { id: 'K01', orderNo: 'OP-2026052601', shipName: '明州2201', flag: '🇨🇳', cargo: '矿石', cargoTon: 45000, customer: '宝钢集团', stage: 0, stageHours: 2.5, urgency: 'normal' },
  { id: 'K02', orderNo: 'OP-2026052602', shipName: '福顺518', flag: '🇨🇳', cargo: '煤炭', cargoTon: 32000, customer: '华能电力', stage: 0, stageHours: 0.5, urgency: 'normal' },
  { id: 'K03', orderNo: 'OP-2026052505', shipName: '港福601', flag: '🇨🇳', cargo: '铁矿石', cargoTon: 55000, customer: '宝钢集团', stage: 1, stageHours: 6.5, urgency: 'warning' },
  { id: 'K04', orderNo: 'OP-2026052506', shipName: '华远2201', flag: '🇨🇳', cargo: '集装箱', cargoTon: 22000, customer: '招商局港口', stage: 1, stageHours: 2.5, urgency: 'normal', bizType: 'CONTAINER' },
  { id: 'K05', orderNo: 'OP-2026052504', shipName: '天洋0088', flag: '🇨🇳', cargo: '大豆', cargoTon: 18000, customer: '中粮集团', stage: 2, stageHours: 2, urgency: 'normal', workOrderNo: 'WO20260525006', planId: 'PL20260525006' },
  { id: 'K06', orderNo: 'OP-2026052501', shipName: '港运1001', flag: '🇨🇳', cargo: '煤炭', cargoTon: 28000, customer: '华能电力', stage: 3, stageHours: 24.5, urgency: 'normal', workOrderNo: 'WO20260525001', planId: 'PL20260525001', costNo: 'OC20260525001', chargeNo: 'CHG202605250001', bizType: 'BULK' },
  { id: 'K07', orderNo: 'OP-2026052502', shipName: '海龙2003', flag: '🇨🇳', cargo: '铁矿石', cargoTon: 52000, customer: '宝钢集团', stage: 3, stageHours: 15, urgency: 'normal', workOrderNo: 'WO20260525002', planId: 'PL20260525002', costNo: 'OC20260525002', chargeNo: 'CHG202605250002', bizType: 'BULK' },
  { id: 'K08', orderNo: 'OP-2026052503', shipName: '振远3301', flag: '🇨🇳', cargo: '集装箱', cargoTon: 620, customer: '招商局港口', stage: 3, stageHours: 28, urgency: 'warning', workOrderNo: 'WO20260525003', planId: 'PL20260525003', costNo: 'OC20260525003', chargeNo: 'FP20260525003', bizType: 'CONTAINER' },
  { id: 'K09', orderNo: 'OP-2026052401', shipName: '粤海601', flag: '🇨🇳', cargo: '化工品', cargoTon: 9600, customer: '中石化', stage: 4, stageHours: 8, urgency: 'warning', workOrderNo: 'WO20260525008', planId: 'PL20260524001' },
  { id: 'K10', orderNo: 'OP-2026052403', shipName: '航运振兴', flag: '🇨🇳', cargo: '铁矿石', cargoTon: 78000, customer: '宝钢集团', stage: 5, stageHours: 6, urgency: 'urgent', workOrderNo: 'WO20260525009', planId: 'PL20260524003', chargeNo: 'CHG202605250006' },
  { id: 'K11', orderNo: 'OP-2026052404', shipName: '顺德兴华', flag: '🇨🇳', cargo: '粮食', cargoTon: 40200, customer: '中粮集团', stage: 5, stageHours: 3.5, urgency: 'normal' },
  { id: 'K12', orderNo: 'OP-2026052301', shipName: '南粤远航', flag: '🇨🇳', cargo: '钢材', cargoTon: 24500, customer: '华钢集团', stage: 6, stageHours: 14, urgency: 'normal' },
  { id: 'K13', orderNo: 'OP-2026052302', shipName: '顺风688', flag: '🇨🇳', cargo: '木材', cargoTon: 6500, customer: '南华货运', stage: 6, stageHours: 28, urgency: 'warning' },
  { id: 'K14', orderNo: 'OP-2026052201', shipName: '粤远01', flag: '🇨🇳', cargo: '煤炭', cargoTon: 35000, customer: '华能电力', stage: 8, stageHours: 72, urgency: 'normal', workOrderNo: 'WO20260522001', costNo: 'OC20260522001' },
  { id: 'K15', orderNo: 'OP-2026052202', shipName: '海洋888', flag: '🇨🇳', cargo: '铁矿石', cargoTon: 62000, customer: '宝钢集团', stage: 8, stageHours: 48, urgency: 'normal' },
])

/** 调度计划 BP 编号与成本/工单 PL 编号映射（P2） */
export const planIdAlias: Record<string, string> = {
  'BP-BOX-D01': 'PL20260525003',
  'BP-BULK-D01': 'PL20260525001',
  'BP-BULK-D02': 'PL20260525002',
  'BP-BULK-N01': 'PL20260525002',
  'BP-TRANSIT-D01': 'PL20260525004',
  'BP-WASTE-D01': 'PL20260525005',
}

export const demoFreightRates = [
  { cargoKeys: ['煤炭', '动力煤'], unit: '元/吨', normal: 1050, vip: 980 },
  { cargoKeys: ['铁矿石', '矿石'], unit: '元/吨', normal: 960, vip: 900 },
  { cargoKeys: ['大豆', '粮食'], unit: '元/吨', normal: 880, vip: 820 },
  { cargoKeys: ['集装箱'], unit: '元/箱', normal: 450, vip: 420 },
  { cargoKeys: ['化工'], unit: '元/吨', normal: 1100, vip: 1020 },
]

const vipCustomers = ['华能电力', '宝钢集团', '宝钢股份', '招商局港口', '中粮集团']

export function resolveFreightUnitPrice(cargoType: string, customer: string): number {
  const rate = demoFreightRates.find(r => r.cargoKeys.some(k => cargoType.includes(k)))
  if (!rate) return 1000
  const isVip = vipCustomers.some(c => customer.includes(c) || c.includes(customer))
  return isVip ? rate.vip : rate.normal
}

/** IoT 实时能耗馈入（演示，写入成本设备子项口径） */
export const demoIotEnergyFeed = ref<{ device: string; kwh: number; amount: number; at: string } | null>(null)

export function syncIotEnergyToCost(deviceName: string, kwh: number, unitPrice = 0.82) {
  const amount = Math.round(kwh * unitPrice)
  demoIotEnergyFeed.value = { device: deviceName, kwh, amount, at: new Date().toLocaleTimeString('zh-CN') }
  return amount
}

export const demoGmStats = computed(() => {
  const costs = demoOperationCosts.value
  const revenue = costs.reduce((s, c) => s + c.revenue, 0)
  const totalCost = costs.reduce((s, c) => s + c.totalCost, 0)
  const profit = revenue - totalCost
  const margin = revenue ? Math.round(profit / revenue * 1000) / 10 : 0
  const activeShips = demoOrders.value.filter(o => o.stage >= 2 && o.stage < 8).length
  const highRisk = costs.filter(c => c.costPerTon > c.standardCostPerTon).length
  return {
    revenueWan: (revenue / 10000).toFixed(0),
    margin,
    profitWan: (profit / 10000).toFixed(1),
    throughputWan: (costs.reduce((s, c) => s + (c.bizType === 'CONTAINER' ? 0 : c.ton), 0) / 10000).toFixed(1),
    teu: costs.filter(c => c.bizType === 'CONTAINER').reduce((s, c) => s + c.ton, 0),
    activeShips,
    highRisk,
  }
})

export function ensureCostForOrder(order: DemoOrder): DemoOperationCost | undefined {
  if (!order.workOrderNo) return undefined
  let cost = demoOperationCosts.value.find(c => c.workOrderId === order.workOrderNo)
  if (!cost) {
    const wo = getWorkOrderByNo(order.workOrderNo)
    const unitPrice = resolveFreightUnitPrice(order.cargo, order.customer)
    const ton = wo?.plannedTon ?? order.cargoTon
    cost = {
      no: `OC${Date.now().toString().slice(-8)}`,
      workOrderId: order.workOrderNo,
      planId: order.planId ?? `PL${order.orderNo.replace(/-/g, '')}`,
      chargeNo: order.chargeNo ?? '',
      ship: order.shipName,
      customer: order.customer,
      berth: wo?.berth ?? '',
      cargoType: order.cargo,
      bizType: order.bizType ?? 'BULK',
      totalCost: Math.round(ton * 14),
      budgetCost: Math.round(ton * 15),
      laborCost: 0, equipCost: 0, energyCost: 0, otherCost: 0,
      planLabor: 0, planEquip: 0, planEnergy: 0, planOther: 0,
      ton,
      costPerTon: 14,
      standardCostPerTon: 15,
      revenue: Math.round(ton * unitPrice),
      contractRate: unitPrice,
      settleStatus: '待核算',
    }
    demoOperationCosts.value.unshift(cost)
  }
  order.costNo = cost.no
  return cost
}

export const demoWorkOrders = ref<DemoWorkOrder[]>([
  { id: '1', no: 'WO20260525001', planNo: 'PL20260525001', orderNo: 'OP-2026052501', type: 'UNLOADING', ship: '港运1001', berth: '1号泊位', yard: 'Y-A', cargoType: '煤炭', team: '甲班', plannedTon: 28000, actualTon: 19040, status: 'IN_PROGRESS', startAt: '05-24 07:00', endAt: '' },
  { id: '2', no: 'WO20260525002', planNo: 'PL20260525002', orderNo: 'OP-2026052502', type: 'UNLOADING', ship: '海龙2003', berth: '2号泊位', yard: 'Y-B', cargoType: '铁矿石', team: '乙班', plannedTon: 52000, actualTon: 21840, status: 'IN_PROGRESS', startAt: '05-25 03:00', endAt: '' },
  { id: '3', no: 'WO20260525003', planNo: 'PL20260525003', orderNo: 'OP-2026052503', type: 'LOADING', ship: '振远3301', berth: '6号泊位', yard: 'CY-1', cargoType: '集装箱', team: '丙班', plannedTon: 620, actualTon: 527, status: 'IN_PROGRESS', startAt: '05-24 19:00', endAt: '' },
  { id: '6', no: 'WO20260525006', planNo: 'PL20260525006', orderNo: 'OP-2026052504', type: 'UNLOADING', ship: '天洋0088', berth: '4号泊位', yard: 'Y-C', cargoType: '大豆', team: '甲班', plannedTon: 18000, actualTon: 2700, status: 'IN_PROGRESS', startAt: '05-25 10:00', endAt: '' },
])

export const demoMeasurements = ref<DemoMeasurement[]>([
  { no: 'WM20260525001', workOrderNo: 'WO20260525001', customer: '华能电力', cargoType: '煤炭', netTon: 32.46, settlementFlag: true, status: 'NORMAL' },
  { no: 'WM20260525002', workOrderNo: 'WO20260525002', customer: '宝钢集团', cargoType: '铁矿石', netTon: 33.9, settlementFlag: true, status: 'NORMAL' },
  { no: 'WM20260525003', workOrderNo: 'WO20260525006', customer: '中粮集团', cargoType: '大豆', netTon: 30.5, settlementFlag: false, status: 'NORMAL' },
])

export const demoCharges = ref<DemoCharge[]>([
  { no: 'CHG202605250001', orderNo: 'OP-2026052501', workOrderNo: 'WO20260525001', customer: '华能电力', amount: 34083, total: 38514, status: 'STATEMENT' },
  { no: 'CHG202605250002', orderNo: 'OP-2026052502', workOrderNo: 'WO20260525002', customer: '宝钢集团', amount: 32544, total: 36775, status: 'CALCULATED' },
  { no: 'CHG202605250006', orderNo: 'OP-2026052403', workOrderNo: 'WO20260525009', customer: '宝钢集团', amount: 32160, total: 36341, status: 'DRAFT' },
])

export const demoSettlements = ref<DemoSettlement[]>([
  { id: '1', no: 'ST202605250001', orderNo: 'OP-2026052501', customer: '华能电力', period: '2026-05-01 ~ 2026-05-25', totalAmount: 328400, taxAmount: 42692, payable: 371092, status: 'CONFIRMED', createdAt: '2026-05-25', confirmedAt: '2026-05-25' },
  { id: '2', no: 'ST202605250002', orderNo: 'OP-2026052502', customer: '宝钢集团', period: '2026-05-01 ~ 2026-05-25', totalAmount: 512600, taxAmount: 66638, payable: 579238, status: 'CALCULATED', createdAt: '2026-05-25', confirmedAt: '' },
  { id: '3', no: 'ST202605250003', orderNo: 'OP-2026052504', customer: '中粮集团', period: '2026-05-01 ~ 2026-05-25', totalAmount: 98200, taxAmount: 12766, payable: 110966, status: 'DRAFT', createdAt: '2026-05-25', confirmedAt: '' },
  { id: '4', no: 'ST202605250004', orderNo: 'OP-2026052503', customer: '招商局港口', period: '2026-05-01 ~ 2026-05-25', totalAmount: 781500, taxAmount: 101595, payable: 883095, status: 'PAID', createdAt: '2026-05-24', confirmedAt: '2026-05-24' },
])

export const demoOperationCosts = ref<DemoOperationCost[]>([
  { no: 'OC20260525001', workOrderId: 'WO20260525001', planId: 'PL20260525001', chargeNo: 'CHG202605250001', ship: '港运1001', customer: '华能电力', berth: '1号泊位', cargoType: '煤炭', bizType: 'BULK', totalCost: 382000, budgetCost: 400000, laborCost: 82000, equipCost: 160000, energyCost: 96000, otherCost: 44000, planLabor: 85000, planEquip: 165000, planEnergy: 100000, planOther: 50000, ton: 28000, costPerTon: 728, standardCostPerTon: 780, revenue: 504000, contractRate: 1200, settleStatus: '已结算' },
  { no: 'OC20260525002', workOrderId: 'WO20260525002', planId: 'PL20260525002', chargeNo: 'CHG202605250002', ship: '海龙2003', customer: '宝钢股份', berth: '2号泊位', cargoType: '铁矿石', bizType: 'BULK', totalCost: 421000, budgetCost: 450000, laborCost: 88000, equipCost: 175000, energyCost: 108000, otherCost: 50000, planLabor: 82000, planEquip: 168000, planEnergy: 98000, planOther: 45000, ton: 52000, costPerTon: 810, standardCostPerTon: 780, revenue: 812000, contractRate: 980, settleStatus: '待结算' },
  { no: 'OC20260525003', workOrderId: 'WO20260525003', planId: 'PL20260525003', chargeNo: 'FP20260525003', ship: '振远3301', customer: '中远海运', berth: '6号泊位', cargoType: '集装箱', bizType: 'CONTAINER', totalCost: 512000, budgetCost: 520000, laborCost: 96000, equipCost: 220000, energyCost: 138000, otherCost: 58000, planLabor: 90000, planEquip: 210000, planEnergy: 125000, planOther: 55000, ton: 620, costPerTon: 826, standardCostPerTon: 800, revenue: 1085000, contractRate: 450, settleStatus: '已结算' },
  { no: 'OC20260525004', workOrderId: 'WO20260525004', planId: 'PL20260525004', chargeNo: 'FP20260525004', ship: '库内作业', customer: '本地仓储', berth: '中转库A', cargoType: '钢材', bizType: 'TRANSIT', totalCost: 86000, budgetCost: 90000, laborCost: 34000, equipCost: 30000, energyCost: 12000, otherCost: 10000, planLabor: 36000, planEquip: 32000, planEnergy: 14000, planOther: 8000, ton: 4200, costPerTon: 205, standardCostPerTon: 220, revenue: 126000, contractRate: 30, settleStatus: '已结算' },
  { no: 'OC20260525005', workOrderId: 'WO20260525005', planId: 'PL20260525005', chargeNo: 'FP20260525005', ship: '外运车队', customer: '城建集团', berth: '废土堆场', cargoType: '建筑渣土', bizType: 'WASTE', totalCost: 128000, budgetCost: 135000, laborCost: 18000, equipCost: 32000, energyCost: 8000, otherCost: 70000, planLabor: 16000, planEquip: 28000, planEnergy: 6000, planOther: 65000, ton: 1800, costPerTon: 711, standardCostPerTon: 750, revenue: 198000, contractRate: 110, settleStatus: '待结算' },
])

export function getOrderById(id: string) {
  return demoOrders.value.find(o => o.id === id)
}

export function getOrderByShip(shipName: string) {
  return demoOrders.value.find(o => o.shipName === shipName)
}

export function getWorkOrderByNo(no: string) {
  return demoWorkOrders.value.find(w => w.no === no)
}

/** 靠泊确认：若无工单则创建并挂到看板订单（P1） */
export function ensureWorkOrderForShip(shipName: string, berth: string): DemoWorkOrder {
  let wo = demoWorkOrders.value.find(w => w.ship === shipName && w.status !== 'COMPLETED')
  if (wo) return wo

  const order = getOrderByShip(shipName)
  const no = `WO${Date.now().toString().slice(-8)}`
  wo = {
    id: String(demoWorkOrders.value.length + 1),
    no,
    planNo: order?.planId ?? `PL-${Date.now()}`,
    orderNo: order?.orderNo ?? `OP-${Date.now()}`,
    type: 'UNLOADING',
    ship: shipName,
    berth,
    yard: 'Y-A',
    cargoType: order?.cargo ?? '散货',
    team: '甲班',
    plannedTon: order?.cargoTon ?? 20000,
    actualTon: 0,
    status: 'ASSIGNED',
    startAt: '',
    endAt: '',
  }
  demoWorkOrders.value.unshift(wo)
  if (order) {
    order.workOrderNo = wo.no
    order.planId = wo.planNo
    if (order.stage < 3) order.stage = 3
  }
  return wo
}

/** 看板推进：同步工单 / 计量 / 计费 / 结算（P1） */
export function advanceDemoOrder(orderId: string): DemoOrder | null {
  const order = getOrderById(orderId)
  if (!order || order.stage >= 8) return null

  order.stage = (order.stage + 1) as KanbanStage
  order.stageHours = 0.5

  const wo = order.workOrderNo ? getWorkOrderByNo(order.workOrderNo) : undefined

  if (order.stage >= 3 && wo && wo.status === 'ASSIGNED') {
    wo.status = 'IN_PROGRESS'
    wo.startAt = new Date().toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(/\//g, '-')
  }
  if (order.stage >= 4 && wo) {
    if (wo.status === 'IN_PROGRESS') {
      wo.status = 'COMPLETED'
      wo.actualTon = wo.plannedTon
      wo.endAt = new Date().toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(/\//g, '-')
    }
    let m = demoMeasurements.value.find(x => x.workOrderNo === wo!.no)
    if (!m) {
      m = {
        no: `WM${Date.now().toString().slice(-8)}`,
        workOrderNo: wo.no,
        customer: order.customer,
        cargoType: wo.cargoType,
        netTon: Math.round(wo.plannedTon / 1000 * 10) / 10,
        settlementFlag: false,
        status: 'NORMAL',
      }
      demoMeasurements.value.unshift(m)
    }
  }
  if (order.stage >= 5 && wo) {
    const m = demoMeasurements.value.find(x => x.workOrderNo === wo.no)
    if (m) m.settlementFlag = true
    let ch = demoCharges.value.find(c => c.workOrderNo === wo.no || c.orderNo === order.orderNo)
    if (!ch) {
      const m = demoMeasurements.value.find(x => x.workOrderNo === wo.no)
      const unitPrice = resolveFreightUnitPrice(wo.cargoType, order.customer)
      const qty = m?.netTon ?? wo.plannedTon / 1000
      const amount = Math.round(qty * unitPrice)
      ch = {
        no: `CHG${Date.now().toString().slice(-8)}`,
        orderNo: order.orderNo,
        workOrderNo: wo.no,
        customer: order.customer,
        amount,
        total: Math.round(amount * 1.13),
        status: 'CALCULATED',
      }
      demoCharges.value.unshift(ch)
      order.chargeNo = ch.no
    } else {
      ch.status = 'CALCULATED'
    }
  }
  if (order.stage >= 6) {
    let st = demoSettlements.value.find(s => s.customer === order.customer && s.status !== 'PAID')
    if (!st) {
      st = {
        id: String(demoSettlements.value.length + 1),
        no: `ST${Date.now().toString().slice(-8)}`,
        orderNo: order.orderNo,
        customer: order.customer,
        period: '2026-05-01 ~ 2026-05-25',
        totalAmount: 120000,
        taxAmount: 15600,
        payable: 135600,
        status: 'CALCULATED',
        createdAt: new Date().toLocaleDateString('zh-CN'),
        confirmedAt: '',
      }
      demoSettlements.value.unshift(st)
    } else if (st.status === 'DRAFT') {
      st.status = 'CALCULATED'
    }
  }
  if (order.stage >= 7) {
    const cost = ensureCostForOrder(order)
    if (cost) cost.settleStatus = '毛利已确认'
  }
  if (order.stage >= 8) {
    const st = demoSettlements.value.find(s => s.customer === order.customer)
    if (st && st.status === 'CALCULATED') {
      st.status = 'CONFIRMED'
      st.confirmedAt = new Date().toLocaleDateString('zh-CN')
    }
    const cost = demoOperationCosts.value.find(c => c.workOrderId === order.workOrderNo)
    if (cost) cost.settleStatus = '已结算'
  }

  return order
}

/** 看板卡片快捷链接（按阶段） */
export function kanbanLinksForOrder(order: DemoOrder): { label: string; path: string; btnType: string }[] {
  const s = order.stage
  if (s <= 1) return [{ label: '查看船舶', path: '/dispatch/ship', btnType: 'primary' }]
  if (s === 2) return [
    { label: '查看作业', path: workOrderPath(order.workOrderNo, order.shipName), btnType: 'primary' },
    { label: '车船匹配', path: '/dispatch/vehicle-ship-match', btnType: '' },
  ]
  if (s === 3) return [
    { label: '查看工单', path: workOrderPath(order.workOrderNo, order.shipName), btnType: 'primary' },
    { label: '去计量', path: `/operation/measurement?workOrderNo=${order.workOrderNo ?? ''}`, btnType: '' },
  ]
  if (s === 4) return [
    { label: '查看计量', path: `/operation/measurement?workOrderNo=${order.workOrderNo ?? ''}`, btnType: 'primary' },
    { label: '去计费', path: '/billing/auto-charge', btnType: 'success' },
  ]
  if (s === 5) return [{ label: '去计费', path: '/billing/auto-charge', btnType: 'warning' }]
  if (s === 6) return [
    { label: '查看结算', path: `/billing/settlement?customer=${encodeURIComponent(order.customer)}`, btnType: 'primary' },
    { label: '推送财务', path: '/billing/finance-sync', btnType: 'success' },
  ]
  if (s === 7) return [
    { label: '成本风险', path: '/cost/analysis', btnType: 'warning' },
    { label: '单票毛利', path: order.costNo ? `/cost/analysis?tab=profit&ship=${encodeURIComponent(order.shipName)}` : '/cost/analysis', btnType: 'primary' },
  ]
  return []
}

/** 按业务类型筛选在途订单（货种业务页 P3） */
export function ordersByBizType(biz: BizType) {
  const cargoMap: Record<BizType, string[]> = {
    BULK: ['煤炭', '铁矿石', '矿石', '大豆', '粮食', '化工'],
    CONTAINER: ['集装箱'],
    TRANSIT: ['钢材', '中转'],
    WASTE: ['渣土', '废土'],
  }
  return demoOrders.value.filter(
    o => o.bizType === biz || cargoMap[biz].some(k => o.cargo.includes(k)),
  )
}

export const kanbanOrdersView = computed(() =>
  demoOrders.value.map(o => ({
    id: o.id,
    orderNo: o.orderNo,
    shipName: o.shipName,
    flag: o.flag,
    cargo: o.cargo,
    cargoTon: o.cargoTon,
    customer: o.customer,
    stage: o.stage,
    stageHours: o.stageHours,
    urgency: o.urgency,
    links: kanbanLinksForOrder(o),
  })),
)

// ── AI 视频告警（与安全工单联动）────────────────────────────
export type AlarmSeverity = 'HIGH' | 'MEDIUM' | 'LOW'
export type AlarmStatus = 'UNHANDLED' | 'HANDLING' | 'HANDLED' | 'IGNORED'

export interface DemoAlarm {
  id: string
  no: string
  type: string
  algoCode: string
  camera: string
  location: string
  linkedShip?: string
  linkedWorkOrderNo?: string
  confidence: number
  severity: AlarmSeverity
  status: AlarmStatus
  alarmAt: string
  handledBy: string
  pauseNote?: string
}

const alarmLocationShip: Record<string, string> = {
  '1号泊位': '港运1001',
  '码头边界': '天洋0088',
  '煤炭堆场': '港运1001',
  '矿石堆场': '海龙2003',
}

export const demoAlarms = ref<DemoAlarm[]>([
  { id: '1', no: 'ALM202605250001', type: '安全帽未佩戴', algoCode: 'helmet_detection', camera: 'CAM-YARD-03', location: '煤炭堆场', linkedShip: '港运1001', confidence: 0.9512, severity: 'HIGH', status: 'UNHANDLED', alarmAt: '22:51:03', handledBy: '' },
  { id: '2', no: 'ALM202605250002', type: '越界告警', algoCode: 'intrusion_detection', camera: 'CAM-GATE-01', location: '主入口', confidence: 0.9134, severity: 'HIGH', status: 'UNHANDLED', alarmAt: '22:49:17', handledBy: '' },
  { id: '3', no: 'ALM202605250003', type: '车辆超速', algoCode: 'vehicle_speed', camera: 'CAM-ROAD-02', location: '港区道路', confidence: 0.8876, severity: 'MEDIUM', status: 'HANDLING', alarmAt: '22:46:32', handledBy: 'admin' },
  { id: '4', no: 'ALM202605250004', type: '烟火识别', algoCode: 'fire_smoke', camera: 'CAM-YARD-01', location: '矿石堆场', linkedShip: '海龙2003', confidence: 0.9688, severity: 'HIGH', status: 'HANDLED', alarmAt: '22:44:55', handledBy: 'operator1' },
  { id: '5', no: 'ALM202605250005', type: '闯禁区告警', algoCode: 'intrusion_detection', camera: 'CAM-DOCK-02', location: '码头边界', linkedShip: '天洋0088', confidence: 0.8203, severity: 'MEDIUM', status: 'UNHANDLED', alarmAt: '22:40:11', handledBy: '' },
  { id: '6', no: 'ALM202605250006', type: '非机动车入港', algoCode: 'vehicle_type', camera: 'CAM-GATE-02', location: '侧门', confidence: 0.7654, severity: 'LOW', status: 'IGNORED', alarmAt: '22:37:44', handledBy: 'admin' },
  { id: '7', no: 'ALM202605250007', type: '安全帽未佩戴', algoCode: 'helmet_detection', camera: 'CAM-DOCK-01', location: '1号泊位', linkedShip: '港运1001', confidence: 0.9001, severity: 'HIGH', status: 'HANDLED', alarmAt: '22:30:22', handledBy: 'operator2' },
  { id: '8', no: 'ALM202605250008', type: '人员倒地', algoCode: 'fall_detection', camera: 'CAM-YARD-02', location: '粮食堆场', confidence: 0.9345, severity: 'HIGH', status: 'HANDLED', alarmAt: '22:25:58', handledBy: 'operator1' },
])

export const demoUnhandledAlarmCount = computed(
  () => demoAlarms.value.filter(a => a.status === 'UNHANDLED').length,
)

/** 高危告警：暂停关联在港作业工单（演示闭环） */
export function pauseWorkOrderForSafety(alarm: DemoAlarm): string | null {
  const ship = alarm.linkedShip ?? alarmLocationShip[alarm.location]
  if (!ship) return null
  alarm.linkedShip = ship
  const wo = demoWorkOrders.value.find(
    w => w.ship === ship && (w.status === 'IN_PROGRESS' || w.status === 'ASSIGNED'),
  )
  if (!wo) return null
  wo.status = 'PAUSED'
  alarm.linkedWorkOrderNo = wo.no
  alarm.pauseNote = `【${alarm.type}】${alarm.location} → 工单 ${wo.no} 已暂停`
  return wo.no
}

// ── 客户主数据（与订单 customer 字段对齐）────────────────────
export interface DemoCustomer {
  id: string
  code: string
  name: string
  shortName: string
  type: string
  category: string
  credit: string
  manager: string
  phone: string
  status: 'ACTIVE' | 'INACTIVE'
  joinAt: string
}

export const demoCustomers = ref<DemoCustomer[]>([
  { id: '1', code: 'CUS001', name: '华能电力股份有限公司', shortName: '华能电力', type: '货主', category: '煤炭', credit: 'A', manager: '张总', phone: '021-1234****', status: 'ACTIVE', joinAt: '2023-01-10' },
  { id: '2', code: 'CUS002', name: '宝钢集团有限公司', shortName: '宝钢集团', type: '货主', category: '矿石', credit: 'AA', manager: '李总', phone: '021-5678****', status: 'ACTIVE', joinAt: '2022-06-15' },
  { id: '3', code: 'CUS003', name: '中粮集团有限公司', shortName: '中粮集团', type: '货主', category: '粮食', credit: 'A', manager: '王经理', phone: '010-9012****', status: 'ACTIVE', joinAt: '2023-03-22' },
  { id: '4', code: 'CUS004', name: '招商局港口控股有限公司', shortName: '招商局港口', type: '航运公司', category: '集装箱', credit: 'AAA', manager: '陈总', phone: '0755-3456****', status: 'ACTIVE', joinAt: '2021-11-08' },
  { id: '5', code: 'CUS005', name: '广东顺达物流车队', shortName: '顺达物流', type: '车队', category: '综合', credit: 'B', manager: '孙队长', phone: '138****5678', status: 'ACTIVE', joinAt: '2024-01-15' },
  { id: '6', code: 'CUS006', name: '五矿资源有限公司', shortName: '五矿资源', type: '货主', category: '矿石', credit: 'A', manager: '周总', phone: '010-7890****', status: 'INACTIVE', joinAt: '2022-09-30' },
])

export function matchCustomerKey(shortName: string, customer: string) {
  return customer.includes(shortName) || shortName.includes(customer)
}

export function customerOrderStats(shortName: string) {
  const orders = demoOrders.value.filter(o => matchCustomerKey(shortName, o.customer))
  const active = orders.filter(o => o.stage >= 2 && o.stage < 8).length
  const settlements = demoSettlements.value.filter(s => matchCustomerKey(shortName, s.customer))
  const costs = demoOperationCosts.value.filter(c => matchCustomerKey(shortName, c.customer))
  return { orderCount: orders.length, activeShips: active, settlementCount: settlements.length, costCount: costs.length, orders }
}

/** 地图在港船进度与看板订单同步 */
export function shipProgressFromStore(shipName: string): number | null {
  const order = getOrderByShip(shipName)
  if (!order) return null
  const wo = order.workOrderNo ? getWorkOrderByNo(order.workOrderNo) : undefined
  if (wo && wo.plannedTon > 0) {
    return Math.min(100, Math.round((wo.actualTon / wo.plannedTon) * 100))
  }
  const stagePct = [0, 5, 12, 35, 55, 72, 88, 95, 100]
  return stagePct[order.stage] ?? 0
}

import { ref, computed, type Ref } from 'vue'
import { getOrderByShip, ensureWorkOrderForShip } from './store'

export const DISPATCH_TODAY = '2026-05-26'

export type DispatchBizType = 'CONTAINER' | 'BULK' | 'TRANSIT' | 'WASTE'
export type DispatchPlanStatus = 'DRAFT' | 'APPROVED' | 'EXECUTING' | 'DONE'
export type VehiclePoolStatus = 'AVAILABLE' | 'QUEUED' | 'WORKING'
export type UrgencyLevel = 'HIGH' | 'NORMAL' | 'LOW'
export type ShiftMatchStatus = 'MATCHED' | 'PARTIAL' | 'UNMATCHED'

export interface DispatchShipInfo {
  ship: string
  berth: string
  cargo: string
  planTon: number
  op: string
  estStart: string
  estEnd: string
  mmsi?: string
}

export interface DispatchVehInfo {
  type: string
  count: number
  loadPoint: string
  unloadPoint: string
  timeWindow: string
  tripTarget: number
  doneTrips: number
  team: string
}

export interface DispatchPlan {
  id: string
  bizType: DispatchBizType
  shift: 'day' | 'night'
  date: string
  status: DispatchPlanStatus
  planTon: number
  doneTon: number
  ship?: DispatchShipInfo
  equipment: { device: string; berth: string; operator: string; status: string }[]
  vehicles: DispatchVehInfo[]
  labor: { role: string; count: number; team: string; lead: string; timeFrom: string; timeTo: string }[]
  timeWindows?: { id: string; window: string; trucks: number; source: string; dest: string; status: string }[]
  warehouseOps?: { type: string; warehouse: string; cargo: string; qty: number; vehicle: string; estTime: string }[]
  note?: string
}

export type BizPlan = DispatchPlan

export interface DispatchVehicle {
  id: string
  plateNo: string
  cargoType: string
  driver: string
  phone: string
  capacity: number
  status: VehiclePoolStatus
  queuePos: number
  location: string
  assignedPlanId?: string
  assignedShip?: string
}

export interface ShipVehicleNeed {
  id: string
  planId: string
  ship: string
  berth: string
  cargoType: string
  opType: string
  needVehicles: number
  assignedVehicles: number
  remainTon: number
  urgency: UrgencyLevel
  plan: { shift: string; need: number; assigned: number; status: ShiftMatchStatus }[]
}

export interface VehicleMatchRecord {
  id: string
  planId: string
  ship: string
  berth: string
  cargoType: string
  shift: string
  vehicleCount: number
  vehicles: string[]
  matchedAt: string
  status: 'WORKING' | 'QUEUED'
}

export interface VehicleAppointment {
  id: string
  queueNo: string
  plateNo: string
  driver: string
  phone: string
  customer: string
  cargoType: string
  opType: string
  plannedAt: string
  status: string
  planId?: string
  ship?: string
  poolVehicleId?: string
}

let plansRef: Ref<DispatchPlan[]> | null = null

/** 由调度计划页注入同源计划列表 */
export function bindDispatchPlans(source: Ref<DispatchPlan[]>) {
  plansRef = source
  rebuildShipVehicleNeeds()
}

function getPlans(): DispatchPlan[] {
  return plansRef?.value ?? []
}

export const demoVehiclePool = ref<DispatchVehicle[]>([
  { id: 'VP01', plateNo: '粤B F2345', cargoType: '散货(通用)', driver: '孙磊', phone: '134****2345', capacity: 35, status: 'QUEUED', queuePos: 1, location: '等待区A', assignedPlanId: 'PL20260525001', assignedShip: '港运1001' },
  { id: 'VP02', plateNo: '粤B G6789', cargoType: '散货(通用)', driver: '周华', phone: '133****6789', capacity: 38, status: 'QUEUED', queuePos: 2, location: '等待区A', assignedPlanId: 'PL20260525001', assignedShip: '港运1001' },
  { id: 'VP03', plateNo: '粤B H0123', cargoType: '集装箱专用', driver: '吴刚', phone: '132****0123', capacity: 30, status: 'AVAILABLE', queuePos: 0, location: '等待区B' },
  { id: 'VP04', plateNo: '粤B J4567', cargoType: '散货(通用)', driver: '郑国', phone: '131****4567', capacity: 40, status: 'AVAILABLE', queuePos: 0, location: '等待区A' },
  { id: 'VP05', plateNo: '粤B K8901', cargoType: '粮食专用', driver: '钱峰', phone: '130****8901', capacity: 32, status: 'QUEUED', queuePos: 3, location: '等待区C', assignedPlanId: 'PL20260525002', assignedShip: '海龙2003' },
  { id: 'VP06', plateNo: '粤B L2345', cargoType: '散货(通用)', driver: '赵辉', phone: '158****2345', capacity: 36, status: 'AVAILABLE', queuePos: 0, location: '等待区A' },
  { id: 'VP07', plateNo: '粤B M6789', cargoType: '集装箱专用', driver: '陈磊', phone: '159****6789', capacity: 30, status: 'AVAILABLE', queuePos: 0, location: '等待区B', assignedPlanId: 'PL20260525003', assignedShip: '振远3301' },
  { id: 'VP08', plateNo: '粤B N0123', cargoType: '矿石专用', driver: '刘刚', phone: '156****0123', capacity: 42, status: 'QUEUED', queuePos: 4, location: '等待区D', assignedPlanId: 'PL20260525002', assignedShip: '海龙2003' },
  { id: 'VP09', plateNo: '粤B A1234', cargoType: '散货(通用)', driver: '张伟', phone: '138****1234', capacity: 35, status: 'WORKING', queuePos: 0, location: '1号泊位', assignedPlanId: 'PL20260525001', assignedShip: '港运1001' },
  { id: 'VP10', plateNo: '粤B B5678', cargoType: '矿石专用', driver: '李明', phone: '139****5678', capacity: 40, status: 'WORKING', queuePos: 0, location: '2号泊位', assignedPlanId: 'PL20260525002', assignedShip: '海龙2003' },
])

export const demoShipVehicleNeeds = ref<ShipVehicleNeed[]>([])

export const demoMatchRecords = ref<VehicleMatchRecord[]>([
  { id: 'MR01', planId: 'PL20260525001', ship: '港运1001', berth: '1号泊位', cargoType: '煤炭', shift: '当前班', vehicleCount: 6, vehicles: ['粤B A1234', '粤B F2345', '粤B G6789'], matchedAt: '07:30', status: 'WORKING' },
  { id: 'MR02', planId: 'PL20260525002', ship: '海龙2003', berth: '2号泊位', cargoType: '铁矿石', shift: '当前班', vehicleCount: 8, vehicles: ['粤B B5678', '粤B K8901', '粤B N0123'], matchedAt: '03:30', status: 'WORKING' },
  { id: 'MR03', planId: 'PL20260525003', ship: '振远3301', berth: '6号泊位', cargoType: '集装箱', shift: '当前班', vehicleCount: 10, vehicles: ['粤B M6789'], matchedAt: '19:30', status: 'WORKING' },
])

export const demoVehicleAppointments = ref<VehicleAppointment[]>([
  { id: '1', queueNo: 'Q240001', plateNo: '粤B A1234', driver: '张伟', phone: '138****1234', customer: '华能电力', cargoType: '煤炭', opType: '入场', plannedAt: '2026-05-26 08:00', status: 'WORKING', planId: 'PL20260525001', ship: '港运1001', poolVehicleId: 'VP09' },
  { id: '2', queueNo: 'Q240002', plateNo: '粤B B5678', driver: '李明', phone: '139****5678', customer: '宝钢集团', cargoType: '矿石', opType: '入场', plannedAt: '2026-05-26 09:00', status: 'WORKING', planId: 'PL20260525002', ship: '海龙2003', poolVehicleId: 'VP10' },
  { id: '3', queueNo: 'Q240003', plateNo: '粤B C9012', driver: '王勇', phone: '137****9012', customer: '中粮集团', cargoType: '粮食', opType: '入场', plannedAt: '2026-05-26 10:00', status: 'WEIGHED_IN' },
  { id: '4', queueNo: 'Q240004', plateNo: '粤B D3456', driver: '陈杰', phone: '136****3456', customer: '华能电力', cargoType: '煤炭', opType: '入场', plannedAt: '2026-05-26 10:30', status: 'ENTERED', planId: 'PL20260525001', ship: '港运1001' },
  { id: '5', queueNo: 'Q240005', plateNo: '粤B E7890', driver: '刘洋', phone: '135****7890', customer: '宝钢集团', cargoType: '矿石', opType: '入场', plannedAt: '2026-05-26 11:00', status: 'CALLED' },
  { id: '6', queueNo: 'Q240006', plateNo: '粤B F2345', driver: '孙磊', phone: '134****2345', customer: '华能电力', cargoType: '煤炭', opType: '入场', plannedAt: '2026-05-26 11:30', status: 'QUEUED', planId: 'PL20260525001', ship: '港运1001', poolVehicleId: 'VP01' },
  { id: '7', queueNo: 'Q240007', plateNo: '粤B G6789', driver: '周华', phone: '133****6789', customer: '宝钢集团', cargoType: '矿石', opType: '入场', plannedAt: '2026-05-26 12:00', status: 'QUEUED', planId: 'PL20260525002', ship: '海龙2003', poolVehicleId: 'VP02' },
  { id: '8', queueNo: 'Q240008', plateNo: '粤B H0123', driver: '吴刚', phone: '132****0123', customer: '招商港口', cargoType: '集装箱', opType: '入场', plannedAt: '2026-05-26 13:00', status: 'CREATED' },
])

export const dispatchVehicleStats = computed(() => ({
  available: demoVehiclePool.value.filter(v => v.status === 'AVAILABLE').length,
  queued: demoVehiclePool.value.filter(v => v.status === 'QUEUED').length,
  working: demoVehiclePool.value.filter(v => v.status === 'WORKING').length,
  unmatchedShips: demoShipVehicleNeeds.value.filter(n => n.assignedVehicles < n.needVehicles).length,
}))

/** 调度驾驶舱 KPI 快照（随 rebuild / tick 刷新） */
export const dispatchPlanKpi = ref({
  executing: 0,
  approved: 0,
  totalPlannedVehicles: 0,
  unmatchedShips: 0,
  matchRecords: 0,
})

export function updateDispatchPlanKpi(date = DISPATCH_TODAY) {
  const plans = getPlans().filter(p => p.date === date)
  dispatchPlanKpi.value = {
    executing: plans.filter(p => p.status === 'EXECUTING').length,
    approved: plans.filter(p => p.status === 'APPROVED').length,
    totalPlannedVehicles: plans.reduce((s, p) => s + p.vehicles.reduce((a, v) => a + v.count, 0), 0),
    unmatchedShips: demoShipVehicleNeeds.value.filter(n => n.assignedVehicles < n.needVehicles).length,
    matchRecords: demoMatchRecords.value.length,
  }
}

export const dispatchCockpitSummary = computed(() => ({
  ...dispatchVehicleStats.value,
  ...dispatchPlanKpi.value,
  appointmentQueued: demoVehicleAppointments.value.filter(a => a.status === 'QUEUED').length,
  appointmentWorking: demoVehicleAppointments.value.filter(a => a.status === 'WORKING').length,
}))

function countAssignedToPlan(planId: string) {
  return demoVehiclePool.value.filter(
    v => v.assignedPlanId === planId && v.status !== 'AVAILABLE',
  ).length
}

function urgencyFromPlan(plan: DispatchPlan): UrgencyLevel {
  const pct = plan.planTon ? plan.doneTon / plan.planTon : 0
  if (plan.ship && pct < 0.3 && plan.status === 'EXECUTING') return 'HIGH'
  if (plan.status === 'APPROVED') return 'LOW'
  return 'NORMAL'
}

function buildShiftRows(plan: DispatchPlan, assigned: number): ShipVehicleNeed['plan'] {
  const dayNeed = plan.vehicles.reduce((s, v) => s + v.count, 0)
  const dayAssigned = Math.min(dayNeed, assigned)
  const nightPlan = getPlans().find(
    p => p.ship?.ship === plan.ship?.ship && p.shift === 'night' && p.date === plan.date,
  )
  const nightNeed = nightPlan?.vehicles.reduce((s, v) => s + v.count, 0) ?? 0
  const nightAssigned = nightPlan ? countAssignedToPlan(nightPlan.id) : 0
  const rows: ShipVehicleNeed['plan'] = [
    {
      shift: plan.shift === 'day' ? '当前班' : '夜班',
      need: dayNeed,
      assigned: dayAssigned,
      status: dayAssigned >= dayNeed ? 'MATCHED' : dayAssigned > 0 ? 'PARTIAL' : 'UNMATCHED',
    },
  ]
  if (nightPlan && plan.shift === 'day') {
    rows.push({
      shift: '夜班(20:00)',
      need: nightNeed,
      assigned: nightAssigned,
      status: nightAssigned >= nightNeed ? 'MATCHED' : nightAssigned > 0 ? 'PARTIAL' : 'UNMATCHED',
    })
  }
  return rows
}

/** 从执行中/已审批计划重建船舶用车需求（车船匹配左侧列表） */
export function rebuildShipVehicleNeeds(date = DISPATCH_TODAY) {
  const seen = new Set<string>()
  const needs: ShipVehicleNeed[] = []

  getPlans()
    .filter(p => p.date === date && p.ship && ['EXECUTING', 'APPROVED'].includes(p.status))
    .filter(p => p.shift === 'day' || !getPlans().some(x => x.ship?.ship === p.ship?.ship && x.shift === 'day' && x.date === date))
    .forEach(plan => {
      const ship = plan.ship!.ship
      if (seen.has(ship)) return
      seen.add(ship)

      const needVehicles = getPlans()
        .filter(p => p.date === date && p.ship?.ship === ship && ['EXECUTING', 'APPROVED'].includes(p.status))
        .reduce((s, p) => s + p.vehicles.reduce((a, v) => a + v.count, 0), 0)

      const assignedVehicles = demoVehiclePool.value.filter(
        v => v.assignedShip === ship && v.status !== 'AVAILABLE',
      ).length

      const order = getOrderByShip(ship)
      const remainTon = order
        ? Math.max(0, Math.round(order.cargoTon * (1 - (order.stage >= 4 ? 0.7 : 0.35))))
        : Math.max(0, plan.planTon - plan.doneTon)

      needs.push({
        id: `SN-${plan.id}`,
        planId: plan.id,
        ship,
        berth: plan.ship!.berth,
        cargoType: plan.ship!.cargo,
        opType: plan.ship!.op,
        needVehicles,
        assignedVehicles,
        remainTon,
        urgency: urgencyFromPlan(plan),
        plan: buildShiftRows(plan, assignedVehicles),
      })
    })

  // 天洋0088：看板在途船，尚无配车（关联工单计划）
  if (!seen.has('天洋0088')) {
    const order = getOrderByShip('天洋0088')
    const tyPlan = getPlans().find(p => p.ship?.ship === '天洋0088' && p.date === date)
    if (order && order.stage >= 2) {
      const need = tyPlan?.vehicles.reduce((s, v) => s + v.count, 0) ?? 8
      needs.push({
        id: 'SN-TY0088',
        planId: tyPlan?.id ?? order.planId ?? 'PL20260525006',
        ship: '天洋0088',
        berth: tyPlan?.ship?.berth ?? '4号泊位',
        cargoType: order.cargo,
        opType: tyPlan?.ship?.op ?? '卸船',
        needVehicles: need,
        assignedVehicles: 0,
        remainTon: Math.max(0, order.cargoTon - (tyPlan?.doneTon ?? 0)),
        urgency: 'LOW',
        plan: [{ shift: '当前班', need, assigned: 0, status: 'UNMATCHED' }],
      })
    }
  }

  demoShipVehicleNeeds.value = needs.sort((a, b) => {
    const order = { HIGH: 0, NORMAL: 1, LOW: 2 }
    return order[a.urgency] - order[b.urgency]
  })
  updateDispatchPlanKpi(date)
}

export function getDispatchPlanById(id: string) {
  return getPlans().find(p => p.id === id)
}

export function getDispatchPlanByShip(ship: string, date = DISPATCH_TODAY) {
  return getPlans().find(p => p.ship?.ship === ship && p.date === date && p.shift === 'day')
    ?? getPlans().find(p => p.ship?.ship === ship && p.date === date)
}

export function dispatchMatchPath(planId?: string, ship?: string) {
  const q = new URLSearchParams()
  if (planId) q.set('planId', planId)
  if (ship) q.set('ship', ship)
  const s = q.toString()
  return `/dispatch/vehicle-ship-match${s ? `?${s}` : ''}`
}

export function dispatchPlanPath(planId?: string, tab?: string) {
  const q = new URLSearchParams()
  if (planId) q.set('planId', planId)
  if (tab) q.set('tab', tab)
  const s = q.toString()
  return `/dispatch/plan${s ? `?${s}` : ''}`
}

export function approveDispatchPlan(plan: DispatchPlan) {
  plan.status = 'APPROVED'
  rebuildShipVehicleNeeds()
}

export function startDispatchPlan(plan: DispatchPlan) {
  plan.status = 'EXECUTING'
  if (plan.ship) {
    ensureWorkOrderForShip(plan.ship.ship, plan.ship.berth)
  }
  rebuildShipVehicleNeeds()
}

export function completeDispatchPlan(plan: DispatchPlan) {
  plan.status = 'DONE'
  plan.doneTon = plan.planTon
  plan.vehicles.forEach(v => {
    v.doneTrips = v.tripTarget
  })
  rebuildShipVehicleNeeds()
}

function syncPlanVehicleAssignment(planId: string) {
  const plan = getDispatchPlanById(planId)
  if (!plan) return
  const assigned = countAssignedToPlan(planId)
  const total = plan.vehicles.reduce((s, v) => s + v.count, 0)
  if (total > 0 && plan.vehicles[0]) {
    plan.vehicles[0].count = Math.max(plan.vehicles[0].count, assigned)
  }
}

function upsertAppointmentForVehicle(v: DispatchVehicle, need: ShipVehicleNeed) {
  let appt = demoVehicleAppointments.value.find(a => a.poolVehicleId === v.id || a.plateNo === v.plateNo)
  if (!appt) {
    appt = {
      id: String(demoVehicleAppointments.value.length + 1),
      queueNo: `Q${Date.now().toString().slice(-6)}`,
      plateNo: v.plateNo,
      driver: v.driver,
      phone: v.phone,
      customer: getOrderByShip(need.ship)?.customer ?? '港区作业',
      cargoType: need.cargoType,
      opType: '入场',
      plannedAt: new Date().toLocaleString('zh-CN'),
      status: 'QUEUED',
      planId: need.planId,
      ship: need.ship,
      poolVehicleId: v.id,
    }
    demoVehicleAppointments.value.unshift(appt)
  } else {
    appt.planId = need.planId
    appt.ship = need.ship
    appt.status = appt.status === 'CREATED' ? 'QUEUED' : appt.status
    appt.poolVehicleId = v.id
  }
}

function addMatchRecord(need: ShipVehicleNeed, plates: string[]) {
  demoMatchRecords.value.unshift({
    id: `MR${Date.now().toString().slice(-6)}`,
    planId: need.planId,
    ship: need.ship,
    berth: need.berth,
    cargoType: need.cargoType,
    shift: '当前班',
    vehicleCount: plates.length,
    vehicles: plates,
    matchedAt: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
    status: 'QUEUED',
  })
}

/** 智能匹配：从车辆池分配至船舶需求，回写计划与预约 */
export function quickMatchVehicles(needId: string): number {
  const need = demoShipVehicleNeeds.value.find(n => n.id === needId)
  if (!need) return 0
  const gap = need.needVehicles - need.assignedVehicles
  if (gap <= 0) return 0

  const candidates = demoVehiclePool.value.filter(v => {
    if (v.status !== 'AVAILABLE') return false
    if (need.cargoType.includes('集装箱')) return v.cargoType.includes('集装箱')
    if (need.cargoType.includes('煤') || need.cargoType.includes('散')) return v.cargoType.includes('散') || v.cargoType.includes('煤')
    if (need.cargoType.includes('铁') || need.cargoType.includes('矿石')) return v.cargoType.includes('矿石') || v.cargoType.includes('散')
    return true
  })

  const picked = candidates.slice(0, gap)
  if (!picked.length) return 0

  const plates: string[] = []
  picked.forEach((v, i) => {
    v.status = 'QUEUED'
    v.queuePos = i + 1
    v.assignedPlanId = need.planId
    v.assignedShip = need.ship
    plates.push(v.plateNo)
    upsertAppointmentForVehicle(v, need)
  })

  need.assignedVehicles = Math.min(need.needVehicles, need.assignedVehicles + picked.length)
  need.plan.forEach(p => {
    if (p.status !== 'MATCHED') {
      p.assigned = Math.min(p.need, p.assigned + picked.length)
      p.status = p.assigned >= p.need ? 'MATCHED' : 'PARTIAL'
    }
  })

  syncPlanVehicleAssignment(need.planId)
  addMatchRecord(need, plates)
  rebuildShipVehicleNeeds()
  return picked.length
}

/** 手动匹配选定车辆 */
export function manualMatchVehicles(needId: string, vehicleIds: string[]): number {
  const need = demoShipVehicleNeeds.value.find(n => n.id === needId)
  if (!need || !vehicleIds.length) return 0

  const picked = demoVehiclePool.value.filter(v => vehicleIds.includes(v.id) && v.status === 'AVAILABLE')
  if (!picked.length) return 0

  const plates: string[] = []
  picked.forEach((v, i) => {
    v.status = 'QUEUED'
    v.queuePos = 90 + i
    v.assignedPlanId = need.planId
    v.assignedShip = need.ship
    plates.push(v.plateNo)
    upsertAppointmentForVehicle(v, need)
  })

  need.assignedVehicles = Math.min(need.needVehicles, need.assignedVehicles + picked.length)
  syncPlanVehicleAssignment(need.planId)
  addMatchRecord(need, plates)
  rebuildShipVehicleNeeds()
  return picked.length
}

/** 叫号：队列车辆进入作业（联动预约状态） */
export function callNextVehicle(): VehicleAppointment | null {
  const appt = demoVehicleAppointments.value.find(a => a.status === 'QUEUED')
  if (!appt) return null
  appt.status = 'CALLED'
  const pool = appt.poolVehicleId
    ? demoVehiclePool.value.find(v => v.id === appt.poolVehicleId)
    : demoVehiclePool.value.find(v => v.plateNo === appt.plateNo)
  if (pool) pool.status = 'QUEUED'
  return appt
}

export function enterVehicleToPort(apptId: string) {
  const appt = demoVehicleAppointments.value.find(a => a.id === apptId)
  if (!appt) return
  appt.status = 'ENTERED'
  const pool = demoVehiclePool.value.find(v => v.plateNo === appt.plateNo)
  if (pool) pool.status = 'WORKING'
}

/** 将车辆池车牌同步到地图车辆元数据（供实况地图高亮） */
export function syncVehiclePoolToMapMarkers(
  markers: { plateNo: string; poolId?: string; planId?: string; ship?: string }[],
) {
  const norm = (p: string) => p.replace(/\s/g, '')
  demoVehiclePool.value.forEach(pool => {
    const m = markers.find(x => norm(x.plateNo) === norm(pool.plateNo))
    if (m) {
      m.poolId = pool.id
      m.planId = pool.assignedPlanId
      m.ship = pool.assignedShip
    }
  })
}

export function tickDispatchExecution() {
  getPlans().forEach(plan => {
    if (plan.status === 'EXECUTING' && plan.doneTon < plan.planTon) {
      plan.doneTon = Math.min(plan.planTon, plan.doneTon + Math.floor(Math.random() * 80 + 40))
      plan.vehicles.forEach(v => {
        if (v.doneTrips < v.tripTarget) {
          v.doneTrips = Math.min(v.tripTarget, v.doneTrips + (Math.random() > 0.5 ? 1 : 0))
        }
      })
    }
  })
  rebuildShipVehicleNeeds()
  updateDispatchPlanKpi()
}

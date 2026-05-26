<script setup lang="ts">
import { ref, computed, reactive, onMounted, onUnmounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { workOrderPath, getOrderByShip } from '@/demo/store'
import {
  bindDispatchPlans,
  approveDispatchPlan,
  startDispatchPlan,
  completeDispatchPlan,
  dispatchMatchPath,
  rebuildShipVehicleNeeds,
  tickDispatchExecution,
  type BizPlan,
} from '@/demo/dispatchStore'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()
const route = useRoute()

function goWorkOrderForPlan(plan: BizPlan) {
  const ship = plan.ship?.ship
  const order = ship ? getOrderByShip(ship) : undefined
  router.push(workOrderPath(order?.workOrderNo, ship))
}

function goCostForPlan(plan: BizPlan) {
  const ship = plan.ship?.ship
  if (ship) router.push(`/cost/analysis?tab=profit&ship=${encodeURIComponent(ship)}`)
  else router.push('/cost/analysis')
}

// ── 页面状态 ──────────────────────────────────────────
const today      = ref((route.query.date as string) || '2026-05-26')
watch(() => route.query.date, (d) => {
  if (d && typeof d === 'string') {
    today.value = d
    rebuildShipVehicleNeeds(d)
  }
})
const activeShift = ref<'all' | 'day' | 'night'>('all')
const activeTab  = ref((route.query.tab as string) || 'overview')
const filterBiz  = ref('ALL')
const highlightPlanId = ref((route.query.planId as string) || '')

watch(() => route.query.tab, (t) => { if (t && typeof t === 'string') activeTab.value = t })
watch(() => route.query.planId, (id) => { highlightPlanId.value = id ? String(id) : '' })

function goVehicleMatch(plan: BizPlan) {
  router.push(dispatchMatchPath(plan.id, plan.ship?.ship))
}

// ── 业务类型配置 ──────────────────────────────────────
const BIZ_CFG = {
  CONTAINER: { label: '集装箱', color: '#0ea5e9', bg: '#dbeafe', icon: '📦', short: '箱' },
  BULK:      { label: '散杂货', color: '#10b981', bg: '#dcfce7', icon: '⛵', short: '散' },
  TRANSIT:   { label: '中转库', color: '#f59e0b', bg: '#fef3c7', icon: '🏭', short: '库' },
  WASTE:     { label: '废土外运', color: '#64748b', bg: '#f1f5f9', icon: '🚚', short: '土' },
}
type BizType = keyof typeof BIZ_CFG

// ── 数据模型 ──────────────────────────────────────────
interface ShipInfo   { ship: string; berth: string; cargo: string; planTon: number; op: string; estStart: string; estEnd: string; mmsi?: string }
interface EquipInfo  { device: string; berth: string; operator: string; status: 'READY' | 'IN_USE' | 'MAINTENANCE' }
interface VehInfo    { type: string; count: number; loadPoint: string; unloadPoint: string; timeWindow: string; tripTarget: number; doneTrips: number; team: string }
interface LaborRole  { role: string; count: number; team: string; lead: string; timeFrom: string; timeTo: string }
interface TimeWindow { id: string; window: string; trucks: number; source: string; dest: string; status: 'PENDING' | 'ACTIVE' | 'DONE' }
interface WhOp       { type: 'IN' | 'OUT'; warehouse: string; cargo: string; qty: number; vehicle: string; estTime: string }

// BizPlan 类型见 @/demo/dispatchStore

// ── 计划数据（调度闭环主数据，绑定至 dispatchStore）────────
const plans = ref<BizPlan[]>([
  // ① 集装箱业务 · 白班
  {
    id: 'PL20260525003', bizType: 'CONTAINER', shift: 'day', date: '2026-05-26',
    status: 'EXECUTING', planTon: 62000, doneTon: 44200,
    ship: { ship: '振远3301', berth: '6号泊位', cargo: '集装箱', planTon: 62000, op: '装卸', estStart: '06:00', estEnd: '20:00', mmsi: '413003301' },
    equipment: [
      { device: '6号岸桥1', berth: '6号泊位', operator: '朱志远', status: 'IN_USE' },
      { device: '6号岸桥2', berth: '6号泊位', operator: '孙继平', status: 'IN_USE' },
      { device: '龙门吊A1', berth: '箱区A',    operator: '李国强', status: 'IN_USE' },
      { device: '龙门吊A2', berth: '箱区A',    operator: '王小明', status: 'IN_USE' },
    ],
    vehicles: [
      { type: '集装箱拖车', count: 8, loadPoint: '6号泊位前沿', unloadPoint: '箱区A', timeWindow: '06:00-20:00', tripTarget: 240, doneTrips: 178, team: '丙班车队' },
      { type: '外拖（提空）', count: 4, loadPoint: '箱区A', unloadPoint: '堆场B', timeWindow: '08:00-18:00', tripTarget: 80, doneTrips: 62, team: '外协车队' },
    ],
    labor: [
      { role: '理箱员',   count: 6,  team: '丙班', lead: '赵大伟', timeFrom: '06:00', timeTo: '18:00' },
      { role: '岸桥操作', count: 4,  team: '丙班', lead: '朱志远', timeFrom: '06:00', timeTo: '18:00' },
      { role: '龙门吊操作', count: 4, team: '丙班', lead: '李国强', timeFrom: '06:00', timeTo: '18:00' },
      { role: '安全员',   count: 2,  team: '安全组', lead: '陈卫东', timeFrom: '06:00', timeTo: '18:00' },
      { role: '理货计量', count: 3,  team: '乙班', lead: '周海涛', timeFrom: '06:00', timeTo: '18:00' },
    ],
    note: '振远3301共840TEU，进口480TEU出口360TEU，优先清关进口箱',
  },

  // ② 散杂货·煤炭 · 白班
  {
    id: 'PL20260525001', bizType: 'BULK', shift: 'day', date: '2026-05-26',
    status: 'EXECUTING', planTon: 28000, doneTon: 19040,
    ship: { ship: '港运1001', berth: '1号泊位', cargo: '煤炭', planTon: 28000, op: '卸船', estStart: '06:00', estEnd: '16:00', mmsi: '413001001' },
    equipment: [
      { device: '1号门机', berth: '1号泊位', operator: '陈志强', status: 'IN_USE' },
      { device: '输送带A', berth: '1号泊位', operator: '自动', status: 'IN_USE' },
      { device: '2号门机', berth: '1号泊位', operator: '刘海涛', status: 'IN_USE' },
    ],
    vehicles: [
      { type: '散货车（煤炭）', count: 12, loadPoint: '1号泊位受料斗', unloadPoint: '煤炭堆场C区', timeWindow: '06:00-16:00', tripTarget: 180, doneTrips: 128, team: '甲班车队' },
    ],
    labor: [
      { role: '门机操作',  count: 2, team: '甲班', lead: '陈志强', timeFrom: '06:00', timeTo: '18:00' },
      { role: '理货计量',  count: 3, team: '乙班', lead: '李明华', timeFrom: '06:00', timeTo: '18:00' },
      { role: '安全员',    count: 2, team: '安全组', lead: '王安', timeFrom: '06:00', timeTo: '18:00' },
      { role: '装卸辅助',  count: 8, team: '外协队', lead: '张顺', timeFrom: '06:00', timeTo: '16:00' },
    ],
    note: '华能电力煤炭卸货，含水检验后入场，计划16:00前完成',
  },

  // ③ 散杂货·铁矿石 · 白班+夜班
  {
    id: 'PL20260525002', bizType: 'BULK', shift: 'day', date: '2026-05-26',
    status: 'EXECUTING', planTon: 30000, doneTon: 12600,
    ship: { ship: '海龙2003', berth: '2号泊位', cargo: '铁矿石', planTon: 52000, op: '卸船', estStart: '06:00', estEnd: '次日06:00', mmsi: '413002003' },
    equipment: [
      { device: '2号抓斗机', berth: '2号泊位', operator: '方建国', status: 'IN_USE' },
      { device: '皮带输送B', berth: '2号泊位', operator: '自动', status: 'IN_USE' },
    ],
    vehicles: [
      { type: '矿石运输车', count: 8, loadPoint: '2号泊位漏斗', unloadPoint: '矿石堆场D区', timeWindow: '06:00-18:00', tripTarget: 140, doneTrips: 48, team: '乙班车队' },
    ],
    labor: [
      { role: '抓斗机操作', count: 2, team: '乙班', lead: '方建国', timeFrom: '06:00', timeTo: '18:00' },
      { role: '计量确认',   count: 2, team: '乙班', lead: '李明华', timeFrom: '06:00', timeTo: '18:00' },
      { role: '装卸辅助',   count: 6, team: '外协队', lead: '张顺', timeFrom: '06:00', timeTo: '18:00' },
    ],
  },

  // ④ 散杂货·铁矿石 · 夜班
  {
    id: 'PL20260525002-N', bizType: 'BULK', shift: 'night', date: '2026-05-26',
    status: 'APPROVED', planTon: 22000, doneTon: 0,
    ship: { ship: '海龙2003', berth: '2号泊位', cargo: '铁矿石', planTon: 22000, op: '续卸', estStart: '18:00', estEnd: '04:00' },
    equipment: [
      { device: '2号抓斗机', berth: '2号泊位', operator: '夜班操作', status: 'READY' },
      { device: '皮带输送B', berth: '2号泊位', operator: '自动', status: 'READY' },
    ],
    vehicles: [
      { type: '矿石运输车', count: 6, loadPoint: '2号泊位漏斗', unloadPoint: '矿石堆场D区', timeWindow: '18:00-04:00', tripTarget: 100, doneTrips: 0, team: '丙班车队' },
    ],
    labor: [
      { role: '抓斗机操作', count: 2, team: '丙班', lead: '赵大伟', timeFrom: '18:00', timeTo: '06:00' },
      { role: '安全夜巡',   count: 2, team: '安全组', lead: '周强', timeFrom: '18:00', timeTo: '06:00' },
      { role: '计量记录',   count: 1, team: '乙班', lead: '黄伟', timeFrom: '18:00', timeTo: '06:00' },
    ],
  },

  // ⑤ 中转库业务 · 白班
  {
    id: 'PL20260525004', bizType: 'TRANSIT', shift: 'day', date: '2026-05-26',
    status: 'EXECUTING', planTon: 15000, doneTon: 6200,
    equipment: [
      { device: '叉车A',  berth: '中转库1',  operator: '刘志', status: 'IN_USE' },
      { device: '叉车B',  berth: '中转库1',  operator: '王涛', status: 'IN_USE' },
      { device: '叉车C',  berth: '中转库2',  operator: '宋飞', status: 'READY'  },
      { device: '传送带', berth: '中转库出口', operator: '自动', status: 'IN_USE' },
    ],
    vehicles: [
      { type: '厢式货车',  count: 6, loadPoint: '中转库1出口', unloadPoint: '客户工厂', timeWindow: '08:00-17:00', tripTarget: 36, doneTrips: 18, team: '外协车队' },
      { type: '半挂车',    count: 3, loadPoint: '中转库2出口', unloadPoint: '火车站场', timeWindow: '09:00-16:00', tripTarget: 9,  doneTrips: 3,  team: '外协车队' },
    ],
    labor: [
      { role: '叉车操作',  count: 3, team: '库区组', lead: '刘志',  timeFrom: '06:00', timeTo: '18:00' },
      { role: '库区理货',  count: 4, team: '库区组', lead: '宋飞',  timeFrom: '08:00', timeTo: '17:00' },
      { role: '单证跟单',  count: 2, team: '业务组', lead: '杨丽',  timeFrom: '08:00', timeTo: '17:30' },
    ],
    warehouseOps: [
      { type: 'IN',  warehouse: '中转库1', cargo: '大豆', qty: 2000, vehicle: '散货车', estTime: '09:00' },
      { type: 'OUT', warehouse: '中转库1', cargo: '大豆', qty: 5000, vehicle: '厢式货车', estTime: '10:00' },
      { type: 'OUT', warehouse: '中转库2', cargo: '化肥', qty: 3000, vehicle: '半挂车', estTime: '13:00' },
      { type: 'IN',  warehouse: '中转库2', cargo: '大豆', qty: 5000, vehicle: '散货车', estTime: '15:00' },
    ],
    note: '中粮集团大豆先出后入；化肥注意防潮，出库后及时封装',
  },

  // ⑥ 废土外运（泥头车）· 白班
  {
    id: 'PL20260525005', bizType: 'WASTE', shift: 'day', date: '2026-05-26',
    status: 'EXECUTING', planTon: 18000, doneTon: 9600,
    equipment: [
      { device: '挖掘机A', berth: '外运场地1', operator: '孙明', status: 'IN_USE' },
      { device: '挖掘机B', berth: '外运场地2', operator: '钱军', status: 'IN_USE' },
      { device: '推土机',  berth: '外运场地1', operator: '李刚', status: 'IN_USE' },
    ],
    vehicles: [
      { type: '泥头车（18m³）', count: 20, loadPoint: '外运场地1', unloadPoint: '消纳点A（石湾）', timeWindow: '06:00-12:00', tripTarget: 80, doneTrips: 52, team: '外包车队（粤B）' },
      { type: '泥头车（18m³）', count: 16, loadPoint: '外运场地2', unloadPoint: '消纳点B（顺德）', timeWindow: '12:00-18:00', tripTarget: 64, doneTrips: 14, team: '外包车队（粤B）' },
    ],
    labor: [
      { role: '挖机操作',  count: 2, team: '外包机械队', lead: '孙明',  timeFrom: '06:00', timeTo: '18:00' },
      { role: '现场调度',  count: 2, team: '内部调度',   lead: '马进',  timeFrom: '06:00', timeTo: '18:00' },
      { role: '安全督查',  count: 2, team: '安全组',     lead: '陈建',  timeFrom: '06:00', timeTo: '18:00' },
      { role: '计量签单',  count: 2, team: '业务组',     lead: '周丽',  timeFrom: '06:00', timeTo: '18:00' },
    ],
    timeWindows: [
      { id: 'TW01', window: '06:00-08:00', trucks: 10, source: '外运场地1', dest: '消纳点A', status: 'DONE'    },
      { id: 'TW02', window: '08:00-10:00', trucks: 10, source: '外运场地1', dest: '消纳点A', status: 'DONE'    },
      { id: 'TW03', window: '10:00-12:00', trucks: 10, source: '外运场地1', dest: '消纳点A', status: 'ACTIVE'  },
      { id: 'TW04', window: '12:00-14:00', trucks: 8,  source: '外运场地2', dest: '消纳点B', status: 'PENDING' },
      { id: 'TW05', window: '14:00-16:00', trucks: 8,  source: '外运场地2', dest: '消纳点B', status: 'PENDING' },
      { id: 'TW06', window: '16:00-18:00', trucks: 8,  source: '外运场地2', dest: '消纳点B', status: 'PENDING' },
    ],
    note: '泥头车须持有消纳点准入证，消纳点A限额200车次，消纳点B限额160车次',
  },

  // ⑦ 散杂货·煤炭（夜班续作）
  {
    id: 'PL20260525002-N2', bizType: 'BULK', shift: 'night', date: '2026-05-26',
    status: 'APPROVED', planTon: 35000, doneTon: 0,
    ship: { ship: '兴港8801', berth: '4号泊位', cargo: '煤炭', planTon: 35000, op: '卸船', estStart: '18:00', estEnd: '次日08:00', mmsi: '413008801' },
    equipment: [
      { device: '4号门机', berth: '4号泊位', operator: '夜班组', status: 'READY' },
      { device: '输送带C', berth: '4号泊位', operator: '自动',   status: 'READY' },
    ],
    vehicles: [
      { type: '散货车（煤炭）', count: 10, loadPoint: '4号泊位受料斗', unloadPoint: '煤炭堆场E区', timeWindow: '18:00-06:00', tripTarget: 160, doneTrips: 0, team: '丙班车队' },
    ],
    labor: [
      { role: '门机操作', count: 2, team: '丙班', lead: '赵大伟', timeFrom: '18:00', timeTo: '06:00' },
      { role: '夜间调度', count: 1, team: '内部', lead: '马进',   timeFrom: '18:00', timeTo: '06:00' },
      { role: '安全夜巡', count: 2, team: '安全组', lead: '周强', timeFrom: '18:00', timeTo: '06:00' },
    ],
  },
])

// ── 辅助 ──────────────────────────────────────────────
const STATUS_CFG = {
  DRAFT:     { label: '草稿', type: 'info'    as const },
  APPROVED:  { label: '已审批', type: 'primary' as const },
  EXECUTING: { label: '执行中', type: 'warning' as const },
  DONE:      { label: '已完成', type: 'success' as const },
}
const EQUIP_STATUS = {
  READY:       { label: '待命',  color: '#10b981' },
  IN_USE:      { label: '作业中', color: '#0ea5e9' },
  MAINTENANCE: { label: '检修',  color: '#ef4444' },
}
const TW_STATUS = {
  DONE:    { label: '已完成', color: '#10b981' },
  ACTIVE:  { label: '进行中', color: '#f59e0b' },
  PENDING: { label: '待开始', color: '#94a3b8' },
}
function statusInfo(s: string) { return STATUS_CFG[s as keyof typeof STATUS_CFG] ?? { label: s, type: 'info' as const } }
function equipStatusInfo(s: string) { return EQUIP_STATUS[s as keyof typeof EQUIP_STATUS] ?? EQUIP_STATUS.READY }
function twStatusInfo(s: string) { return TW_STATUS[s as keyof typeof TW_STATUS] ?? TW_STATUS.PENDING }

function progPct(p: BizPlan) { return p.planTon ? Math.min(100, Math.round(p.doneTon / p.planTon * 100)) : 0 }
function progColor(p: BizPlan) {
  const pct = progPct(p)
  if (p.status === 'DONE') return '#10b981'
  return pct >= 70 ? '#10b981' : pct >= 40 ? '#0ea5e9' : '#f59e0b'
}

// ── 过滤 ──────────────────────────────────────────────
const visiblePlans = computed(() => {
  let list = plans.value.filter(p => p.date === today.value)
  if (activeShift.value !== 'all') list = list.filter(p => p.shift === activeShift.value)
  if (filterBiz.value !== 'ALL')   list = list.filter(p => p.bizType === filterBiz.value)
  return list
})

// ── KPI ───────────────────────────────────────────────
const kpis = computed(() => {
  const all = plans.value.filter(p => p.date === today.value)
  const totalVeh   = all.reduce((s, p) => s + p.vehicles.reduce((a, v) => a + v.count, 0), 0)
  const totalLabor = all.reduce((s, p) => s + p.labor.reduce((a, l) => a + l.count, 0), 0)
  const totalEquip = all.reduce((s, p) => s + p.equipment.filter(e => e.status !== 'MAINTENANCE').length, 0)
  const totalPlanTon  = all.reduce((s, p) => s + p.planTon, 0)
  const totalDoneTon  = all.reduce((s, p) => s + p.doneTon, 0)
  const shipCount = new Set(all.filter(p=>p.ship).map(p=>p.ship!.ship)).size
  return { totalVeh, totalLabor, totalEquip, totalPlanTon, totalDoneTon, shipCount }
})

// ── 人工排班汇总视图 ──────────────────────────────────
const laborSummary = computed(() => {
  const map: Record<string, { team: string; total: number; roles: string[]; plans: string[] }> = {}
  plans.value.filter(p => p.date === today.value).forEach(p => {
    p.labor.forEach(l => {
      if (!map[l.team]) map[l.team] = { team: l.team, total: 0, roles: [], plans: [] }
      map[l.team].total += l.count
      if (!map[l.team].roles.includes(l.role)) map[l.team].roles.push(l.role)
      const tag = BIZ_CFG[p.bizType].label + (p.shift === 'day' ? '白' : '夜')
      if (!map[l.team].plans.includes(tag)) map[l.team].plans.push(tag)
    })
  })
  return Object.values(map)
})

// ── 实时自增 ──────────────────────────────────────────
let ticker: ReturnType<typeof setInterval>
onMounted(() => {
  bindDispatchPlans(plans)
  rebuildShipVehicleNeeds(today.value)
  ticker = setInterval(() => tickDispatchExecution(), 4000)
})
onUnmounted(() => clearInterval(ticker))

// ── 审批 / 开始执行 ──────────────────────────────────
function handleApprove(plan: BizPlan) {
  ElMessageBox.confirm(`确认审批 【${BIZ_CFG[plan.bizType].label}】计划 ${plan.id}？`, '审批确认',
    { confirmButtonText: '审批通过', cancelButtonText: '取消', type: 'warning' }
  ).then(() => {
    approveDispatchPlan(plan)
    ElMessage.success('计划已审批，可前往车船匹配调配车辆')
  }).catch(() => {})
}
function handleStart(plan: BizPlan) {
  startDispatchPlan(plan)
  ElMessage.success(`计划 ${plan.id} 已开始执行，工单已关联，请完成车船匹配`)
}
function handleComplete(plan: BizPlan) {
  completeDispatchPlan(plan)
  ElMessage.success(`计划 ${plan.id} 已标记完成`)
}

// ── 新建计划弹窗 ──────────────────────────────────────
const showCreate = ref(false)
const createStep = ref(0)
const createForm = reactive({
  bizType: 'BULK' as BizType,
  shift: 'day' as 'day' | 'night',
  note: '',
  // 船舶
  hasShip: true,
  ship: '', berth: '', cargo: '煤炭', planTon: 20000, op: '卸船', estStart: '06:00', estEnd: '18:00',
  // 设备
  equipList: [{ device: '1号门机', berth: '', operator: '' }],
  // 车辆
  vehList: [{ type: '散货车', count: 10, loadPoint: '', unloadPoint: '', timeWindow: '06:00-18:00', team: '甲班车队' }],
  // 人工
  laborList: [{ role: '装卸作业', count: 20, team: '甲班', lead: '', timeFrom: '06:00', timeTo: '18:00' }],
  // 时窗（废土外运）
  twList: [{ window: '06:00-08:00', trucks: 10, source: '', dest: '' }],
})

const CARGO_OPTS    = ['煤炭', '铁矿石', '集装箱', '大豆', '化肥', '矿石', '钢材', '废弃土']
const BERTH_OPTS    = ['1号泊位', '2号泊位', '3号泊位', '4号泊位', '5号泊位', '6号泊位', '中转库1', '中转库2', '外运场地1', '外运场地2']
const DEVICE_OPTS   = ['门机', '抓斗机', '岸桥', '龙门吊', '叉车', '推土机', '挖掘机', '皮带输送', '装船机']
const TEAM_OPTS     = ['甲班', '乙班', '丙班', '外协队', '外包车队', '库区组', '安全组', '外包机械队']
const VEH_TYPE_OPTS = ['散货车（煤炭）', '散货车（矿石）', '集装箱拖车', '厢式货车', '半挂车', '泥头车（18m³）', '矿石运输车', '叉车外调']

function submitCreate() {
  ElMessage.success(`${BIZ_CFG[createForm.bizType].label}计划已保存为草稿，请提交审批`)
  showCreate.value = false
  createStep.value = 0
}
</script>

<template>
  <div class="page">

    <!-- ══ 顶部控制栏 ══ -->
    <div class="ctrl-bar">
      <div class="ctrl-left">
        <span class="page-title">调度计划管理</span>
        <el-date-picker v-model="today" type="date" value-format="YYYY-MM-DD" size="small" style="width:140px;margin-left:14px" />
        <el-radio-group v-model="activeShift" size="small" style="margin-left:12px">
          <el-radio-button value="all">全天</el-radio-button>
          <el-radio-button value="day">☀️ 白班</el-radio-button>
          <el-radio-button value="night">🌙 夜班</el-radio-button>
        </el-radio-group>
      </div>
      <div class="ctrl-right">
        <el-button size="small" plain @click="router.push('/dispatch/ship')"><el-icon><Ship /></el-icon>船舶协同</el-button>
        <el-button size="small" plain @click="router.push('/dispatch/vehicle-ship-match')"><el-icon><Sort /></el-icon>车船匹配</el-button>
        <el-button size="small" plain @click="router.push('/cockpit/kanban')"><el-icon><Tickets /></el-icon>业务看板</el-button>
        <el-button type="primary" size="small" @click="showCreate=true;createStep=0"><el-icon><Plus /></el-icon>新建计划</el-button>
      </div>
    </div>

    <!-- ══ KPI 概览条 ══ -->
    <div class="kpi-strip">
      <div class="kpi-item">
        <div class="ki-val" style="color:#0ea5e9">{{ kpis.shipCount }}</div>
        <div class="ki-lbl">在场船舶</div>
      </div>
      <div class="kpi-divider" />
      <div class="kpi-item">
        <div class="ki-val" style="color:#10b981">{{ kpis.totalVeh }}</div>
        <div class="ki-lbl">计划车辆</div>
      </div>
      <div class="kpi-divider" />
      <div class="kpi-item">
        <div class="ki-val" style="color:#f59e0b">{{ kpis.totalLabor }}</div>
        <div class="ki-lbl">在岗人员</div>
      </div>
      <div class="kpi-divider" />
      <div class="kpi-item">
        <div class="ki-val" style="color:#6366f1">{{ kpis.totalEquip }}</div>
        <div class="ki-lbl">运作设备</div>
      </div>
      <div class="kpi-divider" />
      <div class="kpi-item wide">
        <div class="ki-progress-wrap">
          <div class="ki-progress-labels">
            <span>今日计划 <b style="color:#1e293b">{{ (kpis.totalPlanTon/10000).toFixed(1) }}万吨</b></span>
            <span>已完成 <b style="color:#10b981">{{ (kpis.totalDoneTon/10000).toFixed(1) }}万吨</b></span>
            <span style="font-weight:700;color:#0ea5e9">{{ kpis.totalPlanTon ? Math.round(kpis.totalDoneTon/kpis.totalPlanTon*100) : 0 }}%</span>
          </div>
          <el-progress
            :percentage="kpis.totalPlanTon ? Math.round(kpis.totalDoneTon/kpis.totalPlanTon*100) : 0"
            :stroke-width="10" color="#0ea5e9" :show-text="false"
          />
        </div>
      </div>
      <!-- 业务类型快筛 -->
      <div class="kpi-divider" />
      <div class="biz-filters">
        <div
          v-for="(cfg, key) in BIZ_CFG" :key="key"
          class="biz-filter-btn"
          :class="{ active: filterBiz === key }"
          :style="filterBiz === key ? { background: cfg.color, color: '#fff' } : { background: cfg.bg, color: cfg.color }"
          @click="filterBiz = filterBiz === key ? 'ALL' : key"
        >{{ cfg.icon }} {{ cfg.label }}</div>
      </div>
    </div>

    <!-- ══ 今日销售目标来源横幅 ══ -->
    <el-alert
      v-if="route.query.date"
      type="info"
      :closable="false"
      show-icon
      style="margin-bottom:10px"
      :title="`已定位至销售目标日期：${today}（来自销售目标管理）`"
    />

    <div class="sales-target-banner">
      <div class="stb-left">
        <span class="stb-label">📊 今日生产目标（来自销售年度目标拆解）</span>
        <div class="stb-items">
          <span class="stb-item container">📦 集装箱 <b>555 TEU</b></span>
          <span class="stb-sep">·</span>
          <span class="stb-item bulk">⛵ 散杂货 <b>1,650 吨</b></span>
          <span class="stb-sep">·</span>
          <span class="stb-item transit">🏭 中转库 <b>493 吨</b></span>
          <span class="stb-sep">·</span>
          <span class="stb-item waste">🚚 废土外运 <b>1,320 吨</b></span>
          <span class="stb-sep">·</span>
          <span class="stb-revenue">合计目标收入 <b>128 万元</b></span>
        </div>
      </div>
      <el-button size="small" type="primary" plain @click="router.push('/sales/targets')">
        查看销售目标 →
      </el-button>
    </div>

    <!-- ══ 主 Tab ══ -->
    <el-tabs v-model="activeTab" type="border-card" class="main-tabs">

      <!-- ① 计划总览 -->
      <el-tab-pane label="计划总览" name="overview">
        <div v-if="visiblePlans.length === 0" class="empty-tip">当前筛选条件下暂无计划</div>
        <div class="plan-grid">
          <div
            v-for="plan in visiblePlans" :key="plan.id"
            class="plan-card"
            :class="{ 'plan-highlight': highlightPlanId === plan.id }"
            :style="{ borderTopColor: BIZ_CFG[plan.bizType].color }"
          >
            <!-- 计划卡头 -->
            <div class="pc-head">
              <div class="pc-biz" :style="{ background: BIZ_CFG[plan.bizType].bg, color: BIZ_CFG[plan.bizType].color }">
                {{ BIZ_CFG[plan.bizType].icon }} {{ BIZ_CFG[plan.bizType].label }}
              </div>
              <div class="pc-shift-badge" :class="plan.shift">{{ plan.shift === 'day' ? '☀️白班' : '🌙夜班' }}</div>
              <el-tag :type="statusInfo(plan.status).type" size="small" style="margin-left:auto">{{ statusInfo(plan.status).label }}</el-tag>
              <el-dropdown size="small" style="margin-left:8px">
                <el-button size="small" plain circle><el-icon><More /></el-icon></el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item v-if="plan.status==='DRAFT'"    @click="handleApprove(plan)">审批通过</el-dropdown-item>
                    <el-dropdown-item v-if="plan.status==='APPROVED'" @click="handleStart(plan)">开始执行</el-dropdown-item>
                    <el-dropdown-item v-if="plan.status==='EXECUTING'" @click="handleComplete(plan)">标记完成</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>

            <!-- 进度 -->
            <div class="pc-progress">
              <div class="pc-prog-labels">
                <span>{{ (plan.doneTon/10000).toFixed(1) }} / {{ (plan.planTon/10000).toFixed(1) }} 万吨</span>
                <span :style="{ color: progColor(plan), fontWeight:'700' }">{{ progPct(plan) }}%</span>
              </div>
              <el-progress :percentage="progPct(plan)" :color="progColor(plan)" :stroke-width="7" :show-text="false" />
            </div>

            <!-- 执行链：船 → 设备 → 车 → 目的地 -->
            <div class="exec-chain">
              <!-- 船舶节点 -->
              <div v-if="plan.ship" class="chain-node ship-node">
                <div class="cn-icon">🚢</div>
                <div class="cn-body">
                  <div class="cn-title">{{ plan.ship.ship }}</div>
                  <div class="cn-sub">{{ plan.ship.berth }} · {{ plan.ship.op }}</div>
                  <div class="cn-sub">{{ plan.ship.cargo }} · {{ (plan.ship.planTon/10000).toFixed(1) }}万吨</div>
                  <div class="cn-time">{{ plan.ship.estStart }} → {{ plan.ship.estEnd }}</div>
                </div>
              </div>
              <div v-if="plan.ship" class="chain-arrow">▶</div>

              <!-- 设备节点 -->
              <div class="chain-node equip-node">
                <div class="cn-icon">🏗️</div>
                <div class="cn-body">
                  <div class="cn-title">作业设备</div>
                  <div v-for="e in plan.equipment" :key="e.device" class="cn-equip-row">
                    <span>{{ e.device }}</span>
                    <span
                      class="cn-equip-status"
                      :style="{ color: equipStatusInfo(e.status).color }"
                    >{{ equipStatusInfo(e.status).label }}</span>
                  </div>
                </div>
              </div>
              <div class="chain-arrow">▶</div>

              <!-- 车辆节点 -->
              <div class="chain-node veh-node">
                <div class="cn-icon">🚛</div>
                <div class="cn-body">
                  <div class="cn-title">车辆调度</div>
                  <div v-for="v in plan.vehicles" :key="v.type" class="cn-veh-row">
                    <div class="cvr-top">
                      <span class="cvr-type">{{ v.type }}</span>
                      <span class="cvr-count">{{ v.count }}辆</span>
                    </div>
                    <div class="cvr-route">{{ v.loadPoint }} → {{ v.unloadPoint }}</div>
                    <div class="cvr-progress">
                      <span>行程 {{ v.doneTrips }}/{{ v.tripTarget }} 次</span>
                      <span class="cvr-window">{{ v.timeWindow }}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div class="chain-arrow">▶</div>

              <!-- 人工节点 -->
              <div class="chain-node labor-node">
                <div class="cn-icon">👷</div>
                <div class="cn-body">
                  <div class="cn-title">人工排班</div>
                  <div v-for="l in plan.labor" :key="l.role+l.team" class="cn-labor-row">
                    <span class="clr-role">{{ l.role }}</span>
                    <span class="clr-count">{{ l.count }}人</span>
                    <span class="clr-team">{{ l.team }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- 中转库特有：出入库操作时间表 -->
            <div v-if="plan.warehouseOps && plan.warehouseOps.length" class="wh-ops">
              <div class="wh-title">出入库时间计划</div>
              <div class="wh-ops-list">
                <div v-for="op in plan.warehouseOps" :key="op.estTime+op.type" class="wh-op-row" :class="op.type === 'IN' ? 'op-in' : 'op-out'">
                  <span class="wh-op-type">{{ op.type === 'IN' ? '▼ 入库' : '▲ 出库' }}</span>
                  <span>{{ op.warehouse }}</span>
                  <span class="wh-cargo">{{ op.cargo }}</span>
                  <span class="wh-qty">{{ op.qty.toLocaleString() }}吨</span>
                  <span class="wh-veh">{{ op.vehicle }}</span>
                  <span class="wh-time">{{ op.estTime }}</span>
                </div>
              </div>
            </div>

            <!-- 废土外运特有：时窗管理 -->
            <div v-if="plan.timeWindows && plan.timeWindows.length" class="tw-section">
              <div class="tw-title">泥头车时窗管理</div>
              <div class="tw-list">
                <div v-for="tw in plan.timeWindows" :key="tw.id" class="tw-row">
                  <div
                    class="tw-status-dot"
                    :style="{ background: twStatusInfo(tw.status).color }"
                  />
                  <span class="tw-window">{{ tw.window }}</span>
                  <span class="tw-trucks">{{ tw.trucks }}辆</span>
                  <span class="tw-route">{{ tw.source }} → {{ tw.dest }}</span>
                  <span class="tw-lbl" :style="{ color: twStatusInfo(tw.status).color }">{{ twStatusInfo(tw.status).label }}</span>
                </div>
              </div>
            </div>

            <!-- 备注 -->
            <div v-if="plan.note" class="pc-note">💬 {{ plan.note }}</div>

            <!-- 操作按钮 -->
            <div class="pc-actions">
              <el-button v-if="plan.status === 'DRAFT'"     type="success" size="small" @click="handleApprove(plan)">审批</el-button>
              <el-button v-if="plan.status === 'APPROVED'"  type="primary"  size="small" @click="handleStart(plan)">开始执行</el-button>
              <el-button v-if="plan.status === 'EXECUTING'" type="warning"  size="small" @click="handleComplete(plan)">完成</el-button>
              <el-button size="small" plain @click="goWorkOrderForPlan(plan)">工单 →</el-button>
              <el-button size="small" plain @click="goCostForPlan(plan)">成本 →</el-button>
              <el-button size="small" plain @click="goVehicleMatch(plan)">车船匹配 →</el-button>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- ② 人工排班汇总 -->
      <el-tab-pane label="人工排班" name="labor">
        <div class="labor-header">
          <span class="section-title">今日班组出勤汇总</span>
          <el-button size="small" plain @click="router.push('/safety/center')">安全管理 →</el-button>
        </div>
        <!-- 班组汇总卡 -->
        <div class="team-grid">
          <div v-for="team in laborSummary" :key="team.team" class="team-card">
            <div class="tc-head">
              <span class="tc-name">{{ team.team }}</span>
              <span class="tc-count">{{ team.total }} 人</span>
            </div>
            <div class="tc-roles">
              <span v-for="r in team.roles" :key="r" class="tc-role-tag">{{ r }}</span>
            </div>
            <div class="tc-plans">
              <span v-for="p in team.plans" :key="p" class="tc-plan-tag">{{ p }}</span>
            </div>
          </div>
        </div>

        <!-- 详细排班表 -->
        <div class="section-title" style="margin:16px 0 10px">详细岗位排班</div>
        <el-table
          :data="visiblePlans.flatMap(p => p.labor.map(l => ({ ...l, bizType: p.bizType, planId: p.id, shift: p.shift })))"
          stripe size="small"
        >
          <el-table-column label="业务类型" width="100">
            <template #default="{ row }">
              <span class="biz-mini-tag" :style="{ background: BIZ_CFG[row.bizType as BizType].bg, color: BIZ_CFG[row.bizType as BizType].color }">
                {{ BIZ_CFG[row.bizType as BizType].icon }} {{ BIZ_CFG[row.bizType as BizType].label }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="班次" width="70">
            <template #default="{ row }">
              <el-tag :type="row.shift === 'day' ? 'warning' : 'info'" size="small">{{ row.shift === 'day' ? '白班' : '夜班' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="role"  label="岗位/职责" width="110" />
          <el-table-column prop="team"  label="班组"      width="90"  />
          <el-table-column prop="count" label="人数"      width="70"  />
          <el-table-column prop="lead"  label="班长"      width="90"  />
          <el-table-column label="作业时段" width="130">
            <template #default="{ row }">{{ row.timeFrom }} — {{ row.timeTo }}</template>
          </el-table-column>
          <el-table-column prop="planId" label="所属计划" />
        </el-table>
      </el-tab-pane>

      <!-- ③ 车辆调度汇总 -->
      <el-tab-pane label="车辆调度" name="vehicles">
        <div class="labor-header">
          <span class="section-title">今日车辆任务汇总</span>
          <div style="display:flex;gap:8px">
            <el-button size="small" plain @click="router.push('/dispatch/vehicle-map')">实况地图 →</el-button>
            <el-button size="small" plain @click="router.push('/dispatch/vehicle-ship-match')">车船匹配 →</el-button>
            <el-button size="small" plain @click="router.push('/dispatch/vehicle')">进港调度 →</el-button>
          </div>
        </div>
        <el-table
          :data="visiblePlans.flatMap(p => p.vehicles.map(v => ({ ...v, bizType: p.bizType, shift: p.shift, planId: p.id })))"
          stripe size="small"
        >
          <el-table-column label="业务类型" width="100">
            <template #default="{ row }">
              <span class="biz-mini-tag" :style="{ background: BIZ_CFG[row.bizType as BizType].bg, color: BIZ_CFG[row.bizType as BizType].color }">
                {{ BIZ_CFG[row.bizType as BizType].icon }} {{ BIZ_CFG[row.bizType as BizType].label }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="班次" width="70">
            <template #default="{ row }">
              <el-tag :type="row.shift === 'day' ? 'warning' : 'info'" size="small">{{ row.shift === 'day' ? '白班' : '夜班' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="type"  label="车型"      width="140" />
          <el-table-column prop="count" label="计划辆数"  width="85" />
          <el-table-column label="装货点" width="130">
            <template #default="{ row }">{{ row.loadPoint }}</template>
          </el-table-column>
          <el-table-column label="卸货点" width="130">
            <template #default="{ row }">{{ row.unloadPoint }}</template>
          </el-table-column>
          <el-table-column prop="timeWindow" label="时窗" width="130" />
          <el-table-column prop="team" label="负责车队" width="110" />
          <el-table-column prop="planId" label="计划编号" width="130" />
          <el-table-column label="配车" width="140">
            <template #default="{ row }">
              <el-button size="small" link type="primary" @click="router.push(dispatchMatchPath(row.planId, undefined))">
                匹配
              </el-button>
              <el-button size="small" link @click="router.push(`/dispatch/vehicle-map?planId=${row.planId}`)">
                地图
              </el-button>
            </template>
          </el-table-column>
          <el-table-column label="行程进度" min-width="160">
            <template #default="{ row }">
              <div style="display:flex;align-items:center;gap:8px">
                <el-progress
                  :percentage="row.tripTarget ? Math.round(row.doneTrips/row.tripTarget*100) : 0"
                  :stroke-width="6" style="flex:1" :show-text="false"
                  :color="row.doneTrips >= row.tripTarget ? '#10b981' : '#0ea5e9'"
                />
                <span style="font-size:12px;color:#64748b;white-space:nowrap">{{ row.doneTrips }}/{{ row.tripTarget }}次</span>
              </div>
            </template>
          </el-table-column>
        </el-table>

        <!-- 废土外运时窗汇总 -->
        <div v-if="visiblePlans.some(p=>p.bizType==='WASTE' && p.timeWindows?.length)">
          <div class="section-title" style="margin:16px 0 10px">🚚 废土外运时窗管理（泥头车）</div>
          <div class="tw-full-list">
            <div
              v-for="plan in visiblePlans.filter(p=>p.bizType==='WASTE' && p.timeWindows?.length)"
              :key="plan.id"
            >
              <div v-for="tw in plan.timeWindows" :key="tw.id" class="tw-row-full">
                <div class="tw-status-dot" :style="{ background: twStatusInfo(tw.status).color }" />
                <span class="tw-window">{{ tw.window }}</span>
                <span class="tw-trucks"><b>{{ tw.trucks }}</b> 辆泥头车</span>
                <span class="tw-route">{{ tw.source }}</span>
                <span class="tw-arrow">→</span>
                <span class="tw-route">{{ tw.dest }}</span>
                <el-tag
                  size="small"
                  :type="tw.status === 'DONE' ? 'success' : tw.status === 'ACTIVE' ? 'warning' : 'info'"
                >{{ twStatusInfo(tw.status).label }}</el-tag>
              </div>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- ④ 执行跟踪 -->
      <el-tab-pane label="执行跟踪" name="exec">
        <div class="labor-header">
          <span class="section-title">各业务计划完成情况（实时更新）</span>
          <el-button size="small" plain @click="router.push('/operation/measurement')">去计量 →</el-button>
        </div>
        <div class="exec-cards">
          <div v-for="plan in visiblePlans" :key="plan.id" class="exec-card">
            <div class="ec-head">
              <span class="biz-mini-tag" :style="{ background: BIZ_CFG[plan.bizType].bg, color: BIZ_CFG[plan.bizType].color }">
                {{ BIZ_CFG[plan.bizType].icon }} {{ BIZ_CFG[plan.bizType].label }}
              </span>
              <span class="ec-ship">{{ plan.ship?.ship || '无船作业' }}</span>
              <el-tag :type="plan.ship ? 'primary' : 'info'" size="small" style="margin-left:4px">
                {{ plan.shift === 'day' ? '白班' : '夜班' }}
              </el-tag>
              <el-tag :type="statusInfo(plan.status).type" size="small" style="margin-left:4px">{{ statusInfo(plan.status).label }}</el-tag>
            </div>
            <div class="ec-prog-row">
              <div class="ec-prog-nums">
                <span>{{ (plan.doneTon/10000).toFixed(1) }} 万吨</span>
                <span class="ec-sep">/ {{ (plan.planTon/10000).toFixed(1) }} 万吨</span>
                <span :style="{ color: progColor(plan), fontWeight:'700', marginLeft:'8px' }">{{ progPct(plan) }}%</span>
              </div>
              <el-progress :percentage="progPct(plan)" :color="progColor(plan)" :stroke-width="8" :show-text="false" />
            </div>
            <div class="ec-veh-summary">
              <span v-for="v in plan.vehicles" :key="v.type">
                🚛 {{ v.type }} {{ v.count }}辆 · {{ v.doneTrips }}/{{ v.tripTarget }}次
              </span>
            </div>
          </div>
        </div>
        <div class="exec-total">
          <span>全部计划总量：<b>{{ (visiblePlans.reduce((s,p)=>s+p.planTon,0)/10000).toFixed(1) }}万吨</b></span>
          <span>已完成：<b style="color:#10b981">{{ (visiblePlans.reduce((s,p)=>s+p.doneTon,0)/10000).toFixed(1) }}万吨</b></span>
          <span>综合完成率：<b style="color:#0ea5e9;font-size:16px">
            {{ visiblePlans.reduce((s,p)=>s+p.planTon,0) ? Math.round(visiblePlans.reduce((s,p)=>s+p.doneTon,0)/visiblePlans.reduce((s,p)=>s+p.planTon,0)*100) : 0 }}%
          </b></span>
          <el-button size="small" type="primary" plain @click="router.push('/cockpit/gm')" style="margin-left:auto">→ 总经理驾驶舱</el-button>
        </div>
      </el-tab-pane>

    </el-tabs>

    <!-- ══ 新建计划弹窗 ══ -->
    <el-dialog v-model="showCreate" title="新建调度计划" width="820px" draggable>
      <el-steps :active="createStep" finish-status="success" simple style="margin-bottom:20px">
        <el-step title="基本信息" />
        <el-step title="船舶/设备" />
        <el-step title="车辆调度" />
        <el-step title="人工排班" />
      </el-steps>

      <!-- Step 0: 基本信息 -->
      <div v-if="createStep === 0">
        <el-form :model="createForm" label-width="100px" size="small">
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="业务类型" required>
                <el-radio-group v-model="createForm.bizType">
                  <el-radio-button v-for="(cfg, key) in BIZ_CFG" :key="key" :value="key">
                    {{ cfg.icon }} {{ cfg.label }}
                  </el-radio-button>
                </el-radio-group>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="班次" required>
                <el-radio-group v-model="createForm.shift">
                  <el-radio-button value="day">☀️ 白班 06-18</el-radio-button>
                  <el-radio-button value="night">🌙 夜班 18-06</el-radio-button>
                </el-radio-group>
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="16">
            <el-col :span="8">
              <el-form-item label="计划总量(吨)">
                <el-input-number v-model="createForm.planTon" :min="1000" :step="5000" style="width:100%" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="开始时间">
                <el-input v-model="createForm.estStart" placeholder="06:00" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="结束时间">
                <el-input v-model="createForm.estEnd" placeholder="18:00" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item label="计划备注">
            <el-input v-model="createForm.note" type="textarea" :rows="2" placeholder="注意事项、特殊要求等" />
          </el-form-item>
        </el-form>
      </div>

      <!-- Step 1: 船舶/设备 -->
      <div v-if="createStep === 1">
        <el-form label-width="90px" size="small">
          <el-form-item label="涉及船舶">
            <el-switch v-model="createForm.hasShip" active-text="有船舶作业" inactive-text="无船舶（库区/外运）" />
          </el-form-item>
          <template v-if="createForm.hasShip">
            <el-row :gutter="12">
              <el-col :span="6"><el-form-item label="船名"><el-input v-model="createForm.ship" placeholder="船舶名称" /></el-form-item></el-col>
              <el-col :span="6">
                <el-form-item label="泊位">
                  <el-select v-model="createForm.berth" style="width:100%">
                    <el-option v-for="b in BERTH_OPTS" :key="b" :label="b" :value="b" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="6">
                <el-form-item label="货种">
                  <el-select v-model="createForm.cargo" style="width:100%">
                    <el-option v-for="c in CARGO_OPTS" :key="c" :label="c" :value="c" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="6">
                <el-form-item label="作业类型">
                  <el-select v-model="createForm.op" style="width:100%">
                    <el-option label="卸船" value="卸船" /><el-option label="装船" value="装船" /><el-option label="装卸" value="装卸" />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
          </template>
          <div class="form-sub-title">
            🏗️ 设备配置
            <el-button size="small" plain @click="createForm.equipList.push({device:'',berth:'',operator:''})" style="margin-left:8px">+ 添加</el-button>
          </div>
          <div v-for="(e, i) in createForm.equipList" :key="'e'+i" class="form-row">
            <el-select v-model="e.device" placeholder="设备" style="width:130px">
              <el-option v-for="d in DEVICE_OPTS" :key="d" :label="d" :value="d" />
            </el-select>
            <el-select v-model="e.berth" placeholder="作业位置" style="width:130px">
              <el-option v-for="b in BERTH_OPTS" :key="b" :label="b" :value="b" />
            </el-select>
            <el-input v-model="e.operator" placeholder="操作员" style="width:100px" />
            <el-button v-if="createForm.equipList.length>1" type="danger" size="small" plain @click="createForm.equipList.splice(i,1)">删</el-button>
          </div>
        </el-form>
      </div>

      <!-- Step 2: 车辆调度 -->
      <div v-if="createStep === 2">
        <div class="form-sub-title">
          🚛 车辆任务配置（{{ BIZ_CFG[createForm.bizType].label }}）
          <el-button size="small" plain @click="createForm.vehList.push({type:'散货车',count:5,loadPoint:'',unloadPoint:'',timeWindow:'06:00-18:00',team:'甲班车队'})" style="margin-left:8px">+ 添加车型</el-button>
        </div>
        <div v-for="(v, i) in createForm.vehList" :key="'v'+i" class="form-row" style="flex-wrap:wrap;gap:8px;margin-bottom:12px;padding:12px;background:#f8fafc;border-radius:6px">
          <el-select v-model="v.type" style="width:160px">
            <el-option v-for="t in VEH_TYPE_OPTS" :key="t" :label="t" :value="t" />
          </el-select>
          <el-input-number v-model="v.count" :min="1" :max="100" placeholder="辆数" style="width:100px" />
          <el-input v-model="v.loadPoint" placeholder="装货点" style="width:150px" />
          <el-input v-model="v.unloadPoint" placeholder="卸货/目的地" style="width:150px" />
          <el-input v-model="v.timeWindow" placeholder="时窗 06:00-18:00" style="width:150px" />
          <el-input v-model="v.team" placeholder="车队" style="width:120px" />
          <el-button v-if="createForm.vehList.length>1" type="danger" size="small" plain @click="createForm.vehList.splice(i,1)">删</el-button>
        </div>

        <!-- 废土外运专用时窗 -->
        <template v-if="createForm.bizType === 'WASTE'">
          <div class="form-sub-title">
            ⏱️ 泥头车时窗管理
            <el-button size="small" plain @click="createForm.twList.push({window:'',trucks:8,source:'',dest:''})" style="margin-left:8px">+ 添加时窗</el-button>
          </div>
          <div v-for="(tw, i) in createForm.twList" :key="'tw'+i" class="form-row">
            <el-input v-model="tw.window" placeholder="时窗（如10:00-12:00）" style="width:160px" />
            <el-input-number v-model="tw.trucks" :min="1" :max="50" placeholder="辆数" style="width:100px" />
            <el-input v-model="tw.source" placeholder="取土点" style="width:130px" />
            <el-input v-model="tw.dest" placeholder="消纳点" style="width:130px" />
            <el-button v-if="createForm.twList.length>1" type="danger" size="small" plain @click="createForm.twList.splice(i,1)">删</el-button>
          </div>
        </template>
      </div>

      <!-- Step 3: 人工排班 -->
      <div v-if="createStep === 3">
        <div class="form-sub-title">
          👷 人工排班配置
          <el-button size="small" plain @click="createForm.laborList.push({role:'',count:10,team:'甲班',lead:'',timeFrom:'06:00',timeTo:'18:00'})" style="margin-left:8px">+ 添加岗位</el-button>
        </div>
        <div v-for="(l, i) in createForm.laborList" :key="'l'+i" class="form-row" style="flex-wrap:wrap;gap:8px;margin-bottom:8px">
          <el-input v-model="l.role" placeholder="岗位/职责" style="width:130px" />
          <el-input-number v-model="l.count" :min="1" :max="100" placeholder="人数" style="width:90px" />
          <el-select v-model="l.team" style="width:100px">
            <el-option v-for="t in TEAM_OPTS" :key="t" :label="t" :value="t" />
          </el-select>
          <el-input v-model="l.lead" placeholder="班长/负责人" style="width:110px" />
          <el-input v-model="l.timeFrom" placeholder="开始" style="width:80px" />
          <span style="color:#94a3b8">—</span>
          <el-input v-model="l.timeTo" placeholder="结束" style="width:80px" />
          <el-button v-if="createForm.laborList.length>1" type="danger" size="small" plain @click="createForm.laborList.splice(i,1)">删</el-button>
        </div>
      </div>

      <template #footer>
        <el-button v-if="createStep > 0" @click="createStep--">上一步</el-button>
        <el-button @click="showCreate=false">取消</el-button>
        <el-button v-if="createStep < 3" type="primary" @click="createStep++">下一步</el-button>
        <el-button v-if="createStep === 3" type="success" @click="submitCreate">提交保存</el-button>
      </template>
    </el-dialog>

  </div>
</template>

<style scoped>
.page { padding: 2px; }

/* ── 顶栏 ── */
.ctrl-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.ctrl-left, .ctrl-right { display: flex; align-items: center; gap: 8px; }
.page-title { font-size: 17px; font-weight: 700; color: #1e293b; }

/* ── KPI 条 ── */
.kpi-strip {
  display: flex; align-items: center; gap: 0;
  background: #fff; border-radius: 10px; padding: 12px 20px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.08); margin-bottom: 14px; flex-wrap: wrap; gap: 8px;
}
.kpi-item { text-align: center; padding: 0 16px; }
.kpi-item.wide { flex: 1; text-align: left; }
.ki-val { font-size: 24px; font-weight: 700; line-height: 1; }
.ki-lbl { font-size: 11px; color: #64748b; margin-top: 3px; }
.kpi-divider { width: 1px; height: 36px; background: #e2e8f0; flex-shrink: 0; }
.ki-progress-wrap { width: 100%; }
.ki-progress-labels { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: #475569; margin-bottom: 6px; }
.biz-filters { display: flex; gap: 6px; }
.biz-filter-btn { padding: 4px 12px; border-radius: 20px; font-size: 12px; cursor: pointer; font-weight: 600; transition: all 0.15s; user-select: none; }
.biz-filter-btn:hover { opacity: 0.85; }

/* 销售目标来源横幅 */
.sales-target-banner {
  display: flex; align-items: center; justify-content: space-between;
  background: linear-gradient(90deg, #f0f9ff, #e0f2fe);
  border: 1px solid #bae6fd; border-left: 4px solid #0ea5e9;
  border-radius: 8px; padding: 10px 16px; margin-bottom: 14px;
  gap: 12px;
}
.stb-left { display: flex; flex-direction: column; gap: 5px; }
.stb-label { font-size: 12px; font-weight: 600; color: #0369a1; }
.stb-items { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.stb-item { font-size: 12px; color: #475569; }
.stb-item b { color: #1e293b; }
.stb-item.container b { color: #0284c7; }
.stb-item.bulk      b { color: #059669; }
.stb-item.transit   b { color: #d97706; }
.stb-item.waste     b { color: #475569; }
.stb-sep { color: #cbd5e1; }
.stb-revenue { font-size: 12px; color: #6366f1; }
.stb-revenue b { font-size: 13px; font-weight: 700; }

/* ── 计划网格 ── */
.main-tabs { border-radius: 8px; }
.empty-tip { text-align: center; color: #94a3b8; padding: 40px; font-size: 14px; }
.plan-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(520px, 1fr)); gap: 16px; }

/* ── 计划卡 ── */
.plan-card.plan-highlight {
  box-shadow: 0 0 0 2px #f59e0b, 0 4px 12px rgba(245,158,11,0.2);
}
.plan-card {
  background: #fff; border-radius: 10px; padding: 16px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.08); border-top: 3px solid;
  display: flex; flex-direction: column; gap: 12px;
}
.pc-head { display: flex; align-items: center; gap: 8px; }
.pc-biz { padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 700; }
.pc-shift-badge { font-size: 12px; color: #64748b; background: #f1f5f9; padding: 2px 8px; border-radius: 10px; }

/* 进度 */
.pc-progress {}
.pc-prog-labels { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; margin-bottom: 5px; }

/* 执行链 */
.exec-chain { display: flex; align-items: flex-start; gap: 0; overflow-x: auto; padding-bottom: 4px; }
.chain-node {
  flex: 1; min-width: 120px; max-width: 180px;
  background: #f8fafc; border-radius: 8px; padding: 10px;
  display: flex; flex-direction: column; align-items: flex-start; gap: 4px;
}
.ship-node  { border-top: 2px solid #0ea5e9; }
.equip-node { border-top: 2px solid #6366f1; }
.veh-node   { border-top: 2px solid #10b981; }
.labor-node { border-top: 2px solid #f59e0b; }
.chain-arrow { align-self: center; font-size: 14px; color: #cbd5e1; padding: 0 4px; flex-shrink: 0; }
.cn-icon { font-size: 18px; margin-bottom: 2px; }
.cn-body { width: 100%; }
.cn-title { font-size: 12px; font-weight: 700; color: #334155; margin-bottom: 4px; }
.cn-sub  { font-size: 11px; color: #64748b; line-height: 1.4; }
.cn-time { font-size: 10px; color: #94a3b8; margin-top: 2px; }
.cn-equip-row { display: flex; justify-content: space-between; font-size: 11px; padding: 2px 0; }
.cn-equip-status { font-weight: 600; }
.cn-veh-row { font-size: 11px; padding: 3px 0; border-bottom: 1px solid #f1f5f9; }
.cn-veh-row:last-child { border-bottom: none; }
.cvr-top { display: flex; justify-content: space-between; }
.cvr-type { font-weight: 600; color: #334155; }
.cvr-count { color: #10b981; font-weight: 700; }
.cvr-route { color: #64748b; font-size: 10px; }
.cvr-progress { display: flex; justify-content: space-between; font-size: 10px; color: #94a3b8; margin-top: 2px; }
.cvr-window { color: #0ea5e9; }
.cn-labor-row { display: flex; gap: 6px; font-size: 11px; padding: 2px 0; }
.clr-role { flex: 1; color: #334155; }
.clr-count { color: #f59e0b; font-weight: 700; }
.clr-team { color: #94a3b8; font-size: 10px; }

/* 中转库出入库 */
.wh-ops { background: #fffbeb; border-radius: 6px; padding: 10px 12px; border: 1px solid #fde68a; }
.wh-title { font-size: 12px; font-weight: 700; color: #92400e; margin-bottom: 7px; }
.wh-ops-list { display: flex; flex-direction: column; gap: 4px; }
.wh-op-row { display: flex; align-items: center; gap: 10px; font-size: 11px; padding: 3px 6px; border-radius: 4px; }
.op-in  { background: #dcfce7; }
.op-out { background: #fee2e2; }
.wh-op-type { font-weight: 700; width: 50px; }
.wh-cargo { color: #475569; }
.wh-qty { font-weight: 600; color: #0ea5e9; }
.wh-veh { color: #64748b; }
.wh-time { color: #1e293b; font-weight: 700; margin-left: auto; }

/* 废土时窗 */
.tw-section { background: #f8fafc; border-radius: 6px; padding: 10px 12px; border: 1px solid #e2e8f0; }
.tw-title { font-size: 12px; font-weight: 700; color: #475569; margin-bottom: 7px; }
.tw-list { display: flex; flex-direction: column; gap: 4px; }
.tw-row { display: flex; align-items: center; gap: 10px; font-size: 11px; padding: 3px 0; }
.tw-status-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.tw-window { font-weight: 700; color: #1e293b; min-width: 110px; }
.tw-trucks { color: #6366f1; }
.tw-route { color: #475569; flex: 1; }
.tw-lbl { font-size: 10px; font-weight: 600; }

/* 备注 / 操作 */
.pc-note { font-size: 11px; color: #64748b; background: #f0f9ff; padding: 7px 10px; border-radius: 6px; border-left: 3px solid #0ea5e9; }
.pc-actions { display: flex; gap: 6px; flex-wrap: wrap; }

/* 人工排班 */
.labor-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.section-title { font-size: 15px; font-weight: 700; color: #1e293b; }
.team-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 10px; margin-bottom: 14px; }
.team-card { background: #fff; border-radius: 8px; padding: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.07); }
.tc-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.tc-name { font-weight: 700; color: #1e293b; font-size: 14px; }
.tc-count { font-size: 18px; font-weight: 700; color: #0ea5e9; }
.tc-roles { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 6px; }
.tc-role-tag { font-size: 10px; background: #f1f5f9; color: #475569; padding: 1px 6px; border-radius: 4px; }
.tc-plans { display: flex; flex-wrap: wrap; gap: 4px; }
.tc-plan-tag { font-size: 10px; background: #dbeafe; color: #1d4ed8; padding: 1px 6px; border-radius: 4px; }

/* 执行跟踪 */
.exec-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 12px; margin-bottom: 14px; }
.exec-card { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.07); }
.ec-head { display: flex; align-items: center; gap: 6px; margin-bottom: 10px; flex-wrap: wrap; }
.ec-ship { font-weight: 700; color: #1e293b; margin-left: 4px; }
.ec-prog-row { margin-bottom: 8px; }
.ec-prog-nums { display: flex; align-items: baseline; gap: 4px; margin-bottom: 5px; font-size: 13px; }
.ec-sep { color: #94a3b8; font-size: 12px; }
.ec-veh-summary { display: flex; flex-direction: column; gap: 3px; font-size: 11px; color: #64748b; }
.exec-total {
  display: flex; align-items: center; gap: 24px; padding: 12px 16px;
  background: #f8fafc; border-radius: 8px; font-size: 13px; color: #475569;
}
.exec-total b { font-size: 15px; }

/* 车辆 Tab 时窗汇总 */
.tw-full-list { background: #f8fafc; border-radius: 8px; padding: 12px; margin-top: 6px; }
.tw-row-full { display: flex; align-items: center; gap: 12px; padding: 6px 4px; border-bottom: 1px solid #e2e8f0; font-size: 12px; }
.tw-row-full:last-child { border-bottom: none; }
.tw-arrow { color: #94a3b8; }

/* mini 标签 */
.biz-mini-tag { padding: 2px 8px; border-radius: 12px; font-size: 11px; font-weight: 700; white-space: nowrap; }

/* 弹窗表单 */
.form-sub-title { font-size: 13px; font-weight: 700; color: #475569; border-left: 3px solid #0ea5e9; padding-left: 8px; margin: 14px 0 10px; display: flex; align-items: center; }
.form-row { display: flex; align-items: center; gap: 8px; }
</style>

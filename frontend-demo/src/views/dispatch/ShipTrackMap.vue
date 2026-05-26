<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ensureWorkOrderForShip,
  getOrderByShip,
  shipProgressFromStore,
} from '@/demo/store'

// ─── 类型定义 ────────────────────────────────────────
type BerthStatus   = 'WORKING' | 'BERTHING' | 'DEPARTING'
type AnchorStatus  = 'WAITING' | 'DISPATCHABLE'
type OutboundStatus = 'EN_ROUTE' | 'ARRIVED' | 'CONFIRMED'

interface BerthedShip {
  id: string; name: string; mmsi: string; flag: string
  berth: string; berthX: number; berthY: number
  cargo: string; dwt: number
  status: BerthStatus; progress: number; etd: string
  heading: number
}

interface AnchoredShip {
  id: string; name: string; mmsi: string; flag: string
  cargo: string; dwt: number
  waitHours: number; expectedBerth: string
  canDispatch: boolean
  x: number; y: number
  eta: string; owner: string
  loadType: string
}

interface OutboundShip {
  id: string; name: string; mmsi: string; flag: string
  cargo: string; dwt: number; cargoTon: number
  departTime: string; originBerth: string
  destination: string; destCode: string
  eta: string; progress: number
  status: OutboundStatus
  pathKey: string   // 对应 routePaths 的 key
  x: number; y: number   // 当前在路径上的位置
}

// ─── 静态数据 ─────────────────────────────────────────
const berthedShips = ref<BerthedShip[]>([
  { id: 'B1', name: '港运1001', mmsi: '412000001', flag: '🇨🇳', berth: 'B1', berthX: 70,  berthY: 78, cargo: '煤炭',   dwt: 35000, status: 'WORKING',   progress: 68, etd: '今日18:00', heading: 270 },
  { id: 'B2', name: '海龙2003', mmsi: '412000002', flag: '🇨🇳', berth: 'B2', berthX: 190, berthY: 78, cargo: '铁矿石', dwt: 86000, status: 'WORKING',   progress: 42, etd: '明日08:00', heading: 270 },
  { id: 'B3', name: '振远3301', mmsi: '412000003', flag: '🇨🇳', berth: 'B4', berthX: 430, berthY: 78, cargo: '集装箱', dwt: 18000, status: 'WORKING',   progress: 82, etd: '今日23:00', heading: 90  },
  { id: 'B4', name: '天洋0088', mmsi: '412000004', flag: '🇨🇳', berth: 'B5', berthX: 560, berthY: 78, cargo: '大豆',   dwt: 25000, status: 'BERTHING', progress: 8,  etd: '后天',     heading: 260 },
  { id: 'B5', name: '粤南6688', mmsi: '412000005', flag: '🇨🇳', berth: 'B6', berthX: 688, berthY: 78, cargo: '化肥',   dwt: 20000, status: 'WORKING',   progress: 55, etd: '明日16:00', heading: 270 },
])

const anchoredShips = ref<AnchoredShip[]>([
  { id: 'A1', name: '港福601',  mmsi: '412000010', flag: '🇨🇳', cargo: '铁矿石', dwt: 55000, waitHours: 6.5,  expectedBerth: 'B3', canDispatch: true,  x: 240, y: 195, eta: '今日14:00', owner: '广东远海物流',   loadType: '散货' },
  { id: 'A2', name: '华远2201', mmsi: '412000011', flag: '🇨🇳', cargo: '集装箱', dwt: 22000, waitHours: 2.5,  expectedBerth: 'B7', canDispatch: true,  x: 380, y: 215, eta: '今日12:30', owner: '中远海控深圳',   loadType: '集装箱' },
  { id: 'A3', name: '恒顺8802', mmsi: '412000012', flag: '🇨🇳', cargo: '煤炭',   dwt: 70000, waitHours: 10.2, expectedBerth: 'B2', canDispatch: false, x: 520, y: 200, eta: '明日09:00', owner: '大连散货运输公司', loadType: '散货' },
  { id: 'A4', name: '泰达5505', mmsi: '412000013', flag: '🇰🇷', cargo: '化肥',   dwt: 18000, waitHours: 1.2,  expectedBerth: 'B6', canDispatch: true,  x: 640, y: 185, eta: '今日11:00', owner: '现代商船',         loadType: '散货' },
  { id: 'A5', name: '海丰0901', mmsi: '412000014', flag: '🇨🇳', cargo: '大豆',   dwt: 32000, waitHours: 4.8,  expectedBerth: 'B5', canDispatch: false, x: 140, y: 210, eta: '明日午后', owner: '南京物资运输',    loadType: '散货' },
])

const outboundShips = ref<OutboundShip[]>([
  { id: 'O1', name: '南粤远航', mmsi: '412000020', flag: '🇨🇳', cargo: '钢材',   dwt: 28000, cargoTon: 24500, departTime: '昨日 20:30', originBerth: 'B1', destination: '天津港',   destCode: 'CNTJN', eta: '后天 08:00', progress: 55, status: 'EN_ROUTE',  pathKey: 'north', x: 165, y: 88  },
  { id: 'O2', name: '顺德兴华', mmsi: '412000021', flag: '🇨🇳', cargo: '粮食',   dwt: 45000, cargoTon: 40200, departTime: '昨日 14:00', originBerth: 'B3', destination: '上海港',   destCode: 'CNSHA', eta: '明日 16:00', progress: 72, status: 'EN_ROUTE',  pathKey: 'ne',    x: 645, y: 65  },
  { id: 'O3', name: '珠海远达', mmsi: '412000022', flag: '🇨🇳', cargo: '集装箱', dwt: 15000, cargoTon: 8800,  departTime: '今日 02:00', originBerth: 'B6', destination: '新加坡',   destCode: 'SGSIN', eta: '3日后',      progress: 18, status: 'EN_ROUTE',  pathKey: 'se',    x: 622, y: 42  },
  { id: 'O4', name: '粤海601',  mmsi: '412000023', flag: '🇨🇳', cargo: '化工品', dwt: 12000, cargoTon: 9600,  departTime: '前日 08:00', originBerth: 'B5', destination: '广州港',   destCode: 'CNGZH', eta: '昨日到', progress: 98, status: 'ARRIVED',   pathKey: 'west',  x: 68,  y: 105 },
  { id: 'O5', name: '航运振兴', mmsi: '412000024', flag: '🇨🇳', cargo: '铁矿石', dwt: 82000, cargoTon: 78000, departTime: '3日前 16:00', originBerth: 'B2', destination: '青岛港',  destCode: 'CNTAO', eta: '明日 22:00', progress: 85, status: 'EN_ROUTE',  pathKey: 'north', x: 215, y: 38  },
  { id: 'O6', name: '顺风688',  mmsi: '412000025', flag: '🇨🇳', cargo: '木材',   dwt: 8000,  cargoTon: 6500,  departTime: '2日前 10:00', originBerth: 'B4', destination: '东莞港',  destCode: 'CNDGG', eta: '已到港',     progress: 100, status: 'CONFIRMED', pathKey: 'west',  x: 20,  y: 115 },
])

// 离港航线路径（SVG 坐标，800×500 viewBox）
const routePaths: Record<string, { d: string; destLabel: string; destX: number; destY: number }> = {
  north: { d: 'M 370,340 Q 280,220 200,120 Q 150,60 80,10',  destLabel: '北方港口',   destX: 65,  destY: 8   },
  ne:    { d: 'M 370,340 Q 450,240 560,140 Q 640,80 730,5',  destLabel: '华东港口',   destX: 730, destY: 5   },
  se:    { d: 'M 370,340 Q 520,310 640,260 Q 740,210 800,160', destLabel: '东南亚港口', destX: 798, destY: 155 },
  west:  { d: 'M 370,340 Q 250,330 140,340 Q 60,340 10,320', destLabel: '西向港口',   destX: 5,   destY: 318 },
}

// ─── 交互状态 ─────────────────────────────────────────
type PanelType = 'berthed' | 'anchored' | 'outbound'
const activeTab    = ref<PanelType>('berthed')
const selectedItem = ref<BerthedShip | AnchoredShip | OutboundShip | null>(null)
const showBerthModal = ref(false)
const dispatchTarget = ref<AnchoredShip | null>(null)
const route = useRoute()
const router = useRouter()

const highlightShip = computed(() => (route.query.ship as string) || '')

function selectItem(item: BerthedShip | AnchoredShip | OutboundShip, tab: PanelType) {
  activeTab.value = tab
  selectedItem.value = item
}

function syncBerthedProgress() {
  berthedShips.value.forEach((s) => {
    const pct = shipProgressFromStore(s.name)
    if (pct != null) s.progress = pct
  })
}

function focusShipFromQuery(shipName: string) {
  if (!shipName) return
  const berthed = berthedShips.value.find(s => s.name === shipName)
  if (berthed) {
    activeTab.value = 'berthed'
    selectedItem.value = berthed
    return
  }
  const anchored = anchoredShips.value.find(s => s.name === shipName)
  if (anchored) {
    activeTab.value = 'anchored'
    selectedItem.value = anchored
    return
  }
  const outbound = outboundShips.value.find(s => s.name === shipName)
  if (outbound) {
    activeTab.value = 'outbound'
    selectedItem.value = outbound
  }
}

watch(() => route.query.ship, (ship) => {
  if (typeof ship === 'string') focusShipFromQuery(ship)
}, { immediate: true })

onMounted(() => {
  syncBerthedProgress()
})

function isHighlighted(name: string) {
  return highlightShip.value && name === highlightShip.value
}

function goKanbanForShip(name: string) {
  const order = getOrderByShip(name)
  if (order) router.push(`/cockpit/kanban?highlight=${order.id}`)
  else router.push('/cockpit/kanban')
}

// 安排靠泊
function openDispatch(ship: AnchoredShip) {
  dispatchTarget.value = ship
  showBerthModal.value = true
}
function confirmDispatch() {
  if (!dispatchTarget.value) return
  const berthLabel = `${dispatchTarget.value.expectedBerth}号泊位`
  const wo = ensureWorkOrderForShip(dispatchTarget.value.name, berthLabel)
  ElMessage.success(`已向 ${dispatchTarget.value.name} 发送靠泊指令；工单 ${wo.no} 已创建/关联`)
  dispatchTarget.value.canDispatch = false
  showBerthModal.value = false
  syncBerthedProgress()
}

// 确认到港
async function confirmArrival(ship: OutboundShip) {
  await ElMessageBox.confirm(
    `确认【${ship.name}】已安全抵达 ${ship.destination}？\n到港后系统将自动推进相关业务结算流程。`,
    '到港确认',
    { confirmButtonText: '确认到港', cancelButtonText: '取消', type: 'info' }
  )
  ship.status = 'CONFIRMED'
  ship.progress = 100
  ElMessage.success(`${ship.name} 到港已确认，业务结算流程已启动`)
}

// ─── 计算属性 ─────────────────────────────────────────
const dispatchableCount = computed(() => anchoredShips.value.filter(s => s.canDispatch).length)
const pendingArrival    = computed(() => outboundShips.value.filter(s => s.status !== 'CONFIRMED').length)
const arrivedUnconfirmed = computed(() => outboundShips.value.filter(s => s.status === 'ARRIVED').length)

// ─── SVG 辅助 ─────────────────────────────────────────
const berthStatusColor: Record<BerthStatus, string>   = { WORKING: '#0ea5e9', BERTHING: '#f59e0b', DEPARTING: '#10b981' }
const berthStatusLabel: Record<BerthStatus, string>   = { WORKING: '作业中', BERTHING: '靠泊中', DEPARTING: '离港中' }
const outboundStatusColor: Record<OutboundStatus, string> = { EN_ROUTE: '#0ea5e9', ARRIVED: '#f59e0b', CONFIRMED: '#10b981' }
const outboundStatusLabel: Record<OutboundStatus, string> = { EN_ROUTE: '在途', ARRIVED: '已到港(待确认)', CONFIRMED: '已确认' }

function shipOutline(cx: number, cy: number, heading: number, w = 36, h = 12) {
  const r = (heading * Math.PI) / 180
  const sx = cx + Math.sin(r) * h / 2, sy = cy - Math.cos(r) * h / 2
  const b1x = cx - Math.cos(r) * w / 2 - Math.sin(r) * h / 2
  const b1y = cy - Math.sin(r) * w / 2 + Math.cos(r) * h / 2
  const b2x = cx + Math.cos(r) * w / 2 - Math.sin(r) * h / 2
  const b2y = cy + Math.sin(r) * w / 2 + Math.cos(r) * h / 2
  return `M${sx},${sy} L${b1x},${b1y} L${b2x},${b2y} Z`
}
</script>

<template>
  <div class="stp-page">

    <!-- ── 顶部 KPI ── -->
    <div class="kpi-bar">
      <div class="kpi-item" @click="activeTab = 'berthed'">
        <span class="kpi-val" style="color:#0ea5e9">{{ berthedShips.length }}</span>
        <span class="kpi-lbl">在港作业</span>
      </div>
      <div class="kpi-item" @click="activeTab = 'anchored'">
        <span class="kpi-val" style="color:#f59e0b">{{ anchoredShips.length }}</span>
        <span class="kpi-lbl">外锚地等候</span>
        <span v-if="dispatchableCount" class="kpi-badge dispatch">{{ dispatchableCount }} 可调配</span>
      </div>
      <div class="kpi-item" @click="activeTab = 'outbound'">
        <span class="kpi-val" style="color:#10b981">{{ outboundShips.length }}</span>
        <span class="kpi-lbl">离港追踪</span>
        <span v-if="arrivedUnconfirmed" class="kpi-badge arrived">{{ arrivedUnconfirmed }} 待确认</span>
      </div>
      <div class="kpi-sep"></div>
      <div class="kpi-item">
        <span class="kpi-val" style="color:#94a3b8">{{ pendingArrival }}</span>
        <span class="kpi-lbl">未完结离港</span>
      </div>
      <div class="kpi-hydro">
        <span class="hydro-tag" v-for="h in [
          { k: '潮位', v: '+2.8m', c: '#0ea5e9' },
          { k: '风速', v: '4.2m/s', c: '#10b981' },
          { k: '能见度', v: '>10km', c: '#10b981' },
          { k: '浪高', v: '0.6m', c: '#10b981' },
        ]" :key="h.k">
          <span class="ht-key">{{ h.k }}</span>
          <span class="ht-val" :style="{ color: h.c }">{{ h.v }}</span>
        </span>
      </div>
    </div>

    <div class="stp-body">

      <!-- ── 左侧船舶列表 ── -->
      <div class="ship-list-panel">
        <!-- Tab 切换 -->
        <div class="tab-bar">
          <button :class="['tab-btn', activeTab === 'berthed'  ? 'active' : '']" @click="activeTab = 'berthed'">在港({{ berthedShips.length }})</button>
          <button :class="['tab-btn', activeTab === 'anchored' ? 'active' : '']" @click="activeTab = 'anchored'">锚地({{ anchoredShips.length }})</button>
          <button :class="['tab-btn', activeTab === 'outbound' ? 'active' : '']" @click="activeTab = 'outbound'">离港({{ outboundShips.length }})</button>
        </div>

        <!-- 在港船舶 -->
        <div v-if="activeTab === 'berthed'" class="ship-scroll">
          <div
            v-for="s in berthedShips" :key="s.id"
            class="ship-row" :class="{ selected: selectedItem && 'berth' in selectedItem && (selectedItem as BerthedShip).id === s.id, 'ship-highlight': isHighlighted(s.name) }"
            @click="selectItem(s, 'berthed')"
          >
            <span class="sr-flag">{{ s.flag }}</span>
            <div class="sr-info">
              <div class="sr-name">{{ s.name }}</div>
              <div class="sr-meta">{{ s.berth }}号泊位 · {{ s.cargo }}</div>
              <div class="sr-prog">
                <div class="srp-bar" :style="{ width: s.progress + '%', background: berthStatusColor[s.status] }"></div>
              </div>
            </div>
            <div class="sr-right">
              <span class="sr-status" :style="{ color: berthStatusColor[s.status] }">{{ berthStatusLabel[s.status] }}</span>
              <span class="sr-pct">{{ s.progress }}%</span>
            </div>
          </div>
        </div>

        <!-- 锚地船舶 -->
        <div v-if="activeTab === 'anchored'" class="ship-scroll">
          <div
            v-for="s in anchoredShips" :key="s.id"
            class="ship-row anchor-row" :class="{ selected: (selectedItem as AnchoredShip)?.id === s.id }"
            @click="selectItem(s, 'anchored')"
          >
            <span class="sr-flag">{{ s.flag }}</span>
            <div class="sr-info">
              <div class="sr-name">
                {{ s.name }}
                <span v-if="s.canDispatch" class="dispatch-badge">可调配</span>
              </div>
              <div class="sr-meta">{{ s.cargo }} · {{ (s.dwt/10000).toFixed(1) }}万吨</div>
              <div class="sr-meta">等候 {{ s.waitHours }}h · 预排 {{ s.expectedBerth }}号</div>
            </div>
            <div class="sr-right">
              <span class="sr-eta">{{ s.eta }}</span>
            </div>
          </div>
        </div>

        <!-- 离港追踪 -->
        <div v-if="activeTab === 'outbound'" class="ship-scroll">
          <div
            v-for="s in outboundShips" :key="s.id"
            class="ship-row outbound-row"
            :class="[{ selected: (selectedItem as OutboundShip)?.id === s.id }, 'st-' + s.status.toLowerCase()]"
            @click="selectItem(s, 'outbound')"
          >
            <span class="sr-flag">{{ s.flag }}</span>
            <div class="sr-info">
              <div class="sr-name">{{ s.name }}</div>
              <div class="sr-meta">→ {{ s.destination }} · {{ s.cargo }}</div>
              <div class="sr-prog">
                <div class="srp-bar" :style="{ width: s.progress + '%', background: outboundStatusColor[s.status] }"></div>
              </div>
            </div>
            <div class="sr-right">
              <span class="sr-status" :style="{ color: outboundStatusColor[s.status] }">
                {{ outboundStatusLabel[s.status] }}
              </span>
              <span class="sr-pct">{{ s.progress }}%</span>
            </div>
          </div>
        </div>
      </div>

      <!-- ── 中部地图 ── -->
      <div class="map-panel">
        <div class="map-title-row">
          <span class="map-title">港区 AIS 综合态势图</span>
          <span class="map-live"><span class="live-dot"/>实时</span>
        </div>

        <svg class="ship-svg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="deepSea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#040d18"/>
              <stop offset="100%" stop-color="#071e35"/>
            </linearGradient>
            <linearGradient id="shallowSea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#071e35"/>
              <stop offset="100%" stop-color="#0b2f52"/>
            </linearGradient>
            <filter id="glow"><feGaussianBlur stdDeviation="2.5" result="blur"/>
              <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
            <marker id="arrow" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
              <path d="M0,0 L0,6 L6,3 Z" fill="rgba(14,165,233,0.4)"/>
            </marker>
          </defs>

          <!-- 深海 -->
          <rect x="0" y="0" width="800" height="310" fill="url(#deepSea)"/>
          <!-- 浅水 / 港口水域 -->
          <rect x="0" y="300" width="800" height="60" fill="url(#shallowSea)"/>

          <!-- 等深线 -->
          <path d="M0 120 Q200 115 400 122 Q600 128 800 118" fill="none" stroke="rgba(14,165,233,0.06)" stroke-width="1"/>
          <path d="M0 200 Q200 195 400 202 Q600 208 800 198" fill="none" stroke="rgba(14,165,233,0.05)" stroke-width="1"/>

          <!-- ── 离港航线 ── -->
          <g v-for="(ship, idx) in outboundShips" :key="'route-'+ship.id">
            <path
              :d="routePaths[ship.pathKey].d"
              fill="none"
              :stroke="outboundStatusColor[ship.status]"
              stroke-width="1.2"
              stroke-dasharray="6,5"
              :stroke-opacity="ship.status === 'CONFIRMED' ? 0.15 : 0.3"
            />
            <!-- 航线末端目标港标注 -->
            <text
              v-if="idx < 4"
              :x="routePaths[ship.pathKey].destX"
              :y="routePaths[ship.pathKey].destY + 14"
              fill="rgba(148,163,184,0.35)"
              font-size="9"
              text-anchor="middle"
            >{{ ship.destination }}</text>
            <!-- 离港船舶当前位置 -->
            <g
              :transform="`translate(${ship.x},${ship.y})`"
              style="cursor:pointer"
              @click="selectItem(ship, 'outbound')"
            >
              <circle cx="0" cy="0" r="5" :fill="outboundStatusColor[ship.status]" opacity="0.25">
                <animate v-if="ship.status === 'ARRIVED'" attributeName="r" from="5" to="11" dur="2s" repeatCount="indefinite"/>
                <animate v-if="ship.status === 'ARRIVED'" attributeName="opacity" from="0.4" to="0" dur="2s" repeatCount="indefinite"/>
              </circle>
              <path
                d="M0,-7 L4,4 L0,2 L-4,4 Z"
                :fill="outboundStatusColor[ship.status]"
                filter="url(#glow)"
              />
              <text x="0" y="-10" text-anchor="middle" :fill="outboundStatusColor[ship.status]" font-size="8" font-weight="bold">{{ ship.name }}</text>
              <text x="0" y="14"  text-anchor="middle" fill="#64748b" font-size="7">{{ ship.progress }}%</text>
            </g>
          </g>

          <!-- ── 锚地区域 ── -->
          <ellipse cx="400" cy="210" rx="320" ry="65" fill="rgba(245,158,11,0.04)" stroke="rgba(245,158,11,0.18)" stroke-width="1.2" stroke-dasharray="8,5"/>
          <text x="105" y="185" fill="rgba(245,158,11,0.35)" font-size="11" font-style="italic">外锚地</text>
          <text x="105" y="197" fill="rgba(245,158,11,0.22)" font-size="9">Anchorage Area</text>

          <!-- 锚地船舶 -->
          <g v-for="a in anchoredShips" :key="'anc-'+a.id">
            <!-- 可调配脉冲 -->
            <circle v-if="a.canDispatch" :cx="a.x" :cy="a.y" r="14" fill="none" stroke="#f59e0b" stroke-width="1" opacity="0.6">
              <animate attributeName="r" from="12" to="22" dur="2.5s" repeatCount="indefinite"/>
              <animate attributeName="opacity" from="0.5" to="0" dur="2.5s" repeatCount="indefinite"/>
            </circle>
            <!-- 锚标 -->
            <text :x="a.x - 12" :y="a.y + 4" font-size="12" opacity="0.7">⚓</text>
            <!-- 船体 -->
            <rect
              :x="a.x - 10" :y="a.y - 5"
              width="22" height="10" rx="3"
              :fill="a.canDispatch ? 'rgba(245,158,11,0.7)' : 'rgba(100,116,139,0.5)'"
              :stroke="a.canDispatch ? '#f59e0b' : '#475569'"
              stroke-width="1"
              style="cursor:pointer"
              @click="selectItem(a, 'anchored')"
            />
            <text :x="a.x + 1" :y="a.y + 3.5" text-anchor="middle" fill="rgba(0,0,0,0.85)" font-size="7" font-weight="bold">{{ a.name.slice(0,4) }}</text>
            <!-- 等候时长 -->
            <text :x="a.x + 1" :y="a.y + 16" text-anchor="middle" fill="rgba(245,158,11,0.6)" font-size="8">{{ a.waitHours }}h</text>
          </g>

          <!-- 进港航道 -->
          <rect x="340" y="280" width="120" height="28" fill="rgba(14,165,233,0.06)"/>
          <line x1="340" y1="280" x2="340" y2="308" stroke="rgba(14,165,233,0.2)" stroke-width="1" stroke-dasharray="4,4"/>
          <line x1="460" y1="280" x2="460" y2="308" stroke="rgba(14,165,233,0.2)" stroke-width="1" stroke-dasharray="4,4"/>
          <text x="400" y="297" text-anchor="middle" fill="rgba(14,165,233,0.25)" font-size="9" font-style="italic">主航道</text>

          <!-- ── 码头壁 ── -->
          <rect x="0" y="308" width="800" height="10" fill="#162535"/>
          <path d="M0 308 L800 308" stroke="#2d4a6a" stroke-width="1.5"/>

          <!-- 泊位 + 在港船舶 -->
          <g v-for="s in berthedShips" :key="'bs-'+s.id">
            <!-- 泊位框 -->
            <rect
              :x="s.berthX - 54" :y="s.berthY - 80"
              width="108" height="82" rx="3"
              fill="rgba(0,0,0,0.35)"
              :stroke="(selectedItem as BerthedShip)?.id === s.id ? '#fff' : berthStatusColor[s.status]"
              stroke-width="1.2" opacity="0.85"
            />
            <!-- 作业进度条 -->
            <rect :x="s.berthX - 40" :y="s.berthY - 22" width="80" height="5" rx="2" fill="rgba(255,255,255,0.07)"/>
            <rect :x="s.berthX - 40" :y="s.berthY - 22" :width="80 * s.progress / 100" height="5" rx="2" :fill="berthStatusColor[s.status]"/>
            <!-- 船名 -->
            <text :x="s.berthX" :y="s.berthY - 60" text-anchor="middle" fill="#e2e8f0" font-size="10" font-weight="bold">{{ s.name }}</text>
            <text :x="s.berthX" :y="s.berthY - 48" text-anchor="middle" fill="#64748b" font-size="8">{{ s.cargo }}</text>
            <!-- 船体 -->
            <path
              :d="shipOutline(s.berthX, s.berthY - 32, s.heading)"
              :fill="berthStatusColor[s.status]"
              opacity="0.8"
              filter="url(#glow)"
              style="cursor:pointer"
              @click="selectItem(s, 'berthed')"
            />
            <!-- 泊位号 -->
            <text :x="s.berthX" :y="s.berthY + 8" text-anchor="middle" fill="#334155" font-size="8">{{ s.berth }}号泊位</text>
            <!-- 装卸桥 -->
            <template v-if="s.status === 'WORKING'">
              <line :x1="s.berthX - 18" y1="308" :x2="s.berthX - 18" y2="275" stroke="#f59e0b" stroke-width="2.5"/>
              <line :x1="s.berthX - 30" y1="285" :x2="s.berthX - 5"  y2="285" stroke="#f59e0b" stroke-width="1.5"/>
              <circle :cx="s.berthX - 18" cy="275" r="3" fill="#f59e0b"/>
              <line :x1="s.berthX + 18" y1="308" :x2="s.berthX + 18" y2="272" stroke="#f59e0b" stroke-width="2.5"/>
              <line :x1="s.berthX + 6"  y1="283" :x2="s.berthX + 32" y2="283" stroke="#f59e0b" stroke-width="1.5"/>
            </template>
          </g>

          <!-- 陆地 -->
          <rect x="0" y="318" width="800" height="182" fill="#070f18"/>

          <!-- 港区设施 -->
          <rect x="10"  y="328" width="180" height="60" fill="rgba(14,165,233,0.04)"  stroke="rgba(14,165,233,0.1)"  rx="2"/>
          <text x="100" y="345" text-anchor="middle" fill="rgba(14,165,233,0.25)" font-size="9">集装箱堆场</text>
          <rect x="200" y="328" width="160" height="60" fill="rgba(245,158,11,0.04)"  stroke="rgba(245,158,11,0.1)"  rx="2"/>
          <text x="280" y="345" text-anchor="middle" fill="rgba(245,158,11,0.2)"  font-size="9">散杂货堆场</text>
          <rect x="370" y="328" width="120" height="60" fill="rgba(99,102,241,0.04)" stroke="rgba(99,102,241,0.1)"  rx="2"/>
          <text x="430" y="345" text-anchor="middle" fill="rgba(99,102,241,0.3)"   font-size="9">筒仓区</text>
          <rect x="500" y="328" width="140" height="60" fill="rgba(148,163,184,0.03)" stroke="rgba(148,163,184,0.1)" rx="2"/>
          <text x="570" y="345" text-anchor="middle" fill="rgba(148,163,184,0.2)"  font-size="9">中转仓库</text>
          <rect x="650" y="328" width="140" height="60" fill="rgba(20,184,166,0.03)"  stroke="rgba(20,184,166,0.1)"  rx="2"/>
          <text x="720" y="345" text-anchor="middle" fill="rgba(20,184,166,0.22)"  font-size="9">场地租赁区</text>

          <!-- 主干道 -->
          <rect x="0" y="394" width="800" height="18" fill="#050b14"/>
          <line x1="0" y1="403" x2="800" y2="403" stroke="#1e2d3d" stroke-width="1" stroke-dasharray="10,6"/>

          <!-- 闸口 -->
          <rect x="0" y="416" width="800" height="84" fill="#04080f"/>
          <g v-for="(gate, gi) in [
            { x: 50,  label: '入港1', open: true  },
            { x: 175, label: '入港2', open: true  },
            { x: 320, label: '入港3', open: false },
            { x: 480, label: '出港1', open: true  },
            { x: 620, label: '出港2', open: true  },
            { x: 720, label: '出港3', open: true  },
          ]" :key="gi">
            <rect :x="gate.x - 35" y="420" width="70" height="30" rx="2"
              :fill="gate.open ? 'rgba(16,185,129,0.1)' : 'rgba(100,116,139,0.05)'"
              :stroke="gate.open ? 'rgba(16,185,129,0.35)' : 'rgba(100,116,139,0.2)'"
              stroke-width="0.8"/>
            <text :x="gate.x" y="439" text-anchor="middle" :fill="gate.open ? '#10b981' : '#475569'" font-size="9">{{ gate.label }}</text>
          </g>

          <!-- 指北针 -->
          <g transform="translate(760,26)">
            <circle cx="0" cy="0" r="18" fill="rgba(0,0,0,0.5)" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>
            <path d="M0,-13 L4.5,5 L0,2 L-4.5,5 Z" fill="#ef4444"/>
            <path d="M0,13 L4.5,-5 L0,-2 L-4.5,-5 Z" fill="#94a3b8"/>
            <text x="0" y="-17" text-anchor="middle" fill="#e2e8f0" font-size="8">N</text>
          </g>

          <!-- 比例尺 -->
          <line x1="620" y1="494" x2="760" y2="494" stroke="#1e2d3d" stroke-width="2"/>
          <line x1="620" y1="490" x2="620" y2="498" stroke="#1e2d3d" stroke-width="1.5"/>
          <line x1="760" y1="490" x2="760" y2="498" stroke="#1e2d3d" stroke-width="1.5"/>
          <text x="690" y="488" text-anchor="middle" fill="#334155" font-size="8">500m</text>
        </svg>
      </div>

      <!-- ── 右侧详情面板 ── -->
      <div class="detail-panel">
        <template v-if="!selectedItem">
          <div class="no-select">点击船舶查看详情</div>
        </template>

        <!-- 在港船舶详情 -->
        <template v-else-if="activeTab === 'berthed'">
          <div class="detail-card">
            <div class="dc-header">
              <span class="dc-name">{{ (selectedItem as BerthedShip).name }}</span>
              <el-tag :style="{ background: berthStatusColor[(selectedItem as BerthedShip).status] + '22', color: berthStatusColor[(selectedItem as BerthedShip).status], borderColor: 'transparent' }" size="small">
                {{ berthStatusLabel[(selectedItem as BerthedShip).status] }}
              </el-tag>
            </div>
            <el-descriptions :column="1" border size="small">
              <el-descriptions-item label="MMSI">{{ (selectedItem as BerthedShip).mmsi }}</el-descriptions-item>
              <el-descriptions-item label="泊位">{{ (selectedItem as BerthedShip).berth }} 号</el-descriptions-item>
              <el-descriptions-item label="货种">{{ (selectedItem as BerthedShip).cargo }}</el-descriptions-item>
              <el-descriptions-item label="载重吨">{{ ((selectedItem as BerthedShip).dwt / 10000).toFixed(1) }} 万吨</el-descriptions-item>
              <el-descriptions-item label="作业进度">
                <el-progress :percentage="(selectedItem as BerthedShip).progress" :stroke-width="6"/>
              </el-descriptions-item>
              <el-descriptions-item label="预计离港">{{ (selectedItem as BerthedShip).etd }}</el-descriptions-item>
            </el-descriptions>
            <div class="dc-actions">
              <el-button type="primary" size="small" @click="ElMessage.success('指令已发送')">发送指令</el-button>
              <el-button size="small" @click="goKanbanForShip((selectedItem as BerthedShip).name)">业务看板</el-button>
            </div>
          </div>
        </template>

        <!-- 锚地船舶详情 -->
        <template v-else-if="activeTab === 'anchored'">
          <div class="detail-card">
            <div class="dc-header">
              <span class="dc-name">{{ (selectedItem as AnchoredShip).name }}</span>
              <el-tag
                :style="{
                  background: (selectedItem as AnchoredShip).canDispatch ? 'rgba(245,158,11,0.15)' : 'rgba(100,116,139,0.15)',
                  color: (selectedItem as AnchoredShip).canDispatch ? '#f59e0b' : '#64748b',
                  borderColor: 'transparent'
                }"
                size="small"
              >{{ (selectedItem as AnchoredShip).canDispatch ? '可调配' : '等候中' }}</el-tag>
            </div>
            <el-descriptions :column="1" border size="small">
              <el-descriptions-item label="MMSI">{{ (selectedItem as AnchoredShip).mmsi }}</el-descriptions-item>
              <el-descriptions-item label="船东">{{ (selectedItem as AnchoredShip).owner }}</el-descriptions-item>
              <el-descriptions-item label="货种">{{ (selectedItem as AnchoredShip).cargo }}</el-descriptions-item>
              <el-descriptions-item label="载货类型">{{ (selectedItem as AnchoredShip).loadType }}</el-descriptions-item>
              <el-descriptions-item label="载重吨">{{ ((selectedItem as AnchoredShip).dwt / 10000).toFixed(1) }} 万吨</el-descriptions-item>
              <el-descriptions-item label="等候时长">{{ (selectedItem as AnchoredShip).waitHours }} 小时</el-descriptions-item>
              <el-descriptions-item label="预排泊位">{{ (selectedItem as AnchoredShip).expectedBerth }} 号</el-descriptions-item>
              <el-descriptions-item label="预计靠泊">{{ (selectedItem as AnchoredShip).eta }}</el-descriptions-item>
            </el-descriptions>
            <div class="dc-actions">
              <el-button
                v-if="(selectedItem as AnchoredShip).canDispatch"
                type="warning"
                size="small"
                @click="openDispatch(selectedItem as AnchoredShip)"
              >安排靠泊</el-button>
              <el-button size="small" @click="ElMessage.success('通知已发送')">通知船方</el-button>
            </div>
          </div>
        </template>

        <!-- 离港追踪详情 -->
        <template v-else-if="activeTab === 'outbound'">
          <div class="detail-card">
            <div class="dc-header">
              <span class="dc-name">{{ (selectedItem as OutboundShip).name }}</span>
              <el-tag
                :style="{
                  background: outboundStatusColor[(selectedItem as OutboundShip).status] + '22',
                  color: outboundStatusColor[(selectedItem as OutboundShip).status],
                  borderColor: 'transparent'
                }"
                size="small"
              >{{ outboundStatusLabel[(selectedItem as OutboundShip).status] }}</el-tag>
            </div>

            <!-- 航程进度 -->
            <div class="voyage-progress">
              <div class="vp-ports">
                <span class="vp-port">本港</span>
                <div class="vp-track">
                  <div class="vpt-line"></div>
                  <div class="vpt-fill" :style="{ width: (selectedItem as OutboundShip).progress + '%', background: outboundStatusColor[(selectedItem as OutboundShip).status] }"></div>
                  <div class="vpt-ship" :style="{ left: (selectedItem as OutboundShip).progress + '%' }">🚢</div>
                </div>
                <span class="vp-port">{{ (selectedItem as OutboundShip).destination }}</span>
              </div>
              <div class="vp-pct">已完成 {{ (selectedItem as OutboundShip).progress }}%</div>
            </div>

            <el-descriptions :column="1" border size="small">
              <el-descriptions-item label="MMSI">{{ (selectedItem as OutboundShip).mmsi }}</el-descriptions-item>
              <el-descriptions-item label="货物">{{ (selectedItem as OutboundShip).cargo }}</el-descriptions-item>
              <el-descriptions-item label="货量">{{ (selectedItem as OutboundShip).cargoTon.toLocaleString() }} 吨</el-descriptions-item>
              <el-descriptions-item label="起运泊位">{{ (selectedItem as OutboundShip).originBerth }} 号</el-descriptions-item>
              <el-descriptions-item label="离港时间">{{ (selectedItem as OutboundShip).departTime }}</el-descriptions-item>
              <el-descriptions-item label="目的港">{{ (selectedItem as OutboundShip).destination }} ({{ (selectedItem as OutboundShip).destCode }})</el-descriptions-item>
              <el-descriptions-item label="预计到港">{{ (selectedItem as OutboundShip).eta }}</el-descriptions-item>
            </el-descriptions>

            <div class="dc-actions">
              <el-button
                v-if="(selectedItem as OutboundShip).status === 'ARRIVED'"
                type="success"
                size="small"
                @click="confirmArrival(selectedItem as OutboundShip)"
              >✓ 确认到港</el-button>
              <el-button
                v-if="(selectedItem as OutboundShip).status === 'CONFIRMED'"
                type="success"
                size="small"
                disabled
              >已确认到港</el-button>
              <el-button size="small" @click="ElMessage.info('AIS数据已刷新')">刷新位置</el-button>
            </div>
          </div>
        </template>

        <!-- 港口水文 -->
        <div class="hydro-card">
          <div class="hc-title">水文实况</div>
          <div class="hc-grid">
            <div class="hcg-item" v-for="h in [
              { k: '当前潮位', v: '+2.8m',    c: '#0ea5e9' },
              { k: '风速',     v: '4.2m/s',   c: '#10b981' },
              { k: '风向',     v: '东南风',    c: '#10b981' },
              { k: '能见度',   v: '＞10km',    c: '#10b981' },
              { k: '浪高',     v: '0.6m',     c: '#10b981' },
              { k: '水温',     v: '24.5°C',   c: '#0ea5e9' },
            ]" :key="h.k">
              <span class="hcg-k">{{ h.k }}</span>
              <span class="hcg-v" :style="{ color: h.c }">{{ h.v }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ── 安排靠泊 Modal ── -->
    <el-dialog v-model="showBerthModal" title="安排靠泊" width="380px">
      <template v-if="dispatchTarget">
        <div class="dispatch-modal">
          <div class="dm-ship">
            <span class="dm-name">{{ dispatchTarget.name }}</span>
            <el-tag type="warning" size="small">可调配</el-tag>
          </div>
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="货种">{{ dispatchTarget.cargo }}</el-descriptions-item>
            <el-descriptions-item label="载重吨">{{ (dispatchTarget.dwt/10000).toFixed(1) }}万吨</el-descriptions-item>
            <el-descriptions-item label="已等候">{{ dispatchTarget.waitHours }}h</el-descriptions-item>
            <el-descriptions-item label="建议泊位">{{ dispatchTarget.expectedBerth }}号</el-descriptions-item>
          </el-descriptions>
          <div class="dm-note">
            <el-icon style="color:#f59e0b">⚠</el-icon>
            确认后系统将向船方发送靠泊指令，并同步给引航员和系缆组安排作业。
          </div>
        </div>
      </template>
      <template #footer>
        <el-button @click="showBerthModal = false">取消</el-button>
        <el-button type="warning" @click="confirmDispatch">确认安排靠泊</el-button>
      </template>
    </el-dialog>

  </div>
</template>

<style scoped>
.stp-page { background: #060c14; min-height: 100%; display: flex; flex-direction: column; gap: 8px; padding: 6px; color: #e2e8f0; }

/* ── KPI 栏 ── */
.kpi-bar { display: flex; align-items: center; gap: 6px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; padding: 8px 14px; flex-wrap: wrap; }
.kpi-item { display: flex; flex-direction: column; align-items: center; padding: 0 16px; border-right: 1px solid rgba(255,255,255,0.07); cursor: pointer; position: relative; }
.kpi-item:last-of-type { border-right: none; }
.kpi-val { font-size: 22px; font-weight: 700; line-height: 1; }
.kpi-lbl { font-size: 10px; color: #64748b; }
.kpi-badge { position: absolute; top: -4px; right: 2px; font-size: 9px; padding: 1px 5px; border-radius: 8px; font-weight: 600; }
.kpi-badge.dispatch { background: rgba(245,158,11,0.2); color: #f59e0b; }
.kpi-badge.arrived  { background: rgba(16,185,129,0.2);  color: #10b981; }
.kpi-sep { width: 1px; height: 32px; background: rgba(255,255,255,0.08); margin: 0 6px; }
.kpi-hydro { display: flex; gap: 12px; margin-left: 8px; flex-wrap: wrap; }
.hydro-tag { display: flex; gap: 5px; align-items: center; }
.ht-key { font-size: 11px; color: #475569; }
.ht-val { font-size: 11px; font-weight: 600; }

/* ── 主体 ── */
.stp-body { display: flex; gap: 10px; flex: 1; min-height: 0; }

/* ── 左侧列表 ── */
.ship-list-panel { width: 220px; flex-shrink: 0; background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.06); border-radius: 10px; display: flex; flex-direction: column; overflow: hidden; }
.tab-bar { display: flex; border-bottom: 1px solid rgba(255,255,255,0.06); }
.tab-btn { flex: 1; padding: 8px 4px; font-size: 11px; color: #64748b; background: none; border: none; cursor: pointer; transition: all 0.15s; }
.tab-btn:hover { color: #94a3b8; background: rgba(255,255,255,0.03); }
.tab-btn.active { color: #e2e8f0; background: rgba(14,165,233,0.08); border-bottom: 2px solid #0ea5e9; }
.ship-scroll { flex: 1; overflow-y: auto; padding: 6px; }
.ship-row { display: flex; align-items: flex-start; gap: 8px; padding: 8px 6px; border-radius: 6px; cursor: pointer; margin-bottom: 4px; border: 1px solid transparent; transition: all 0.15s; }
.ship-row:hover { background: rgba(255,255,255,0.04); }
.ship-row.selected { background: rgba(14,165,233,0.08); border-color: rgba(14,165,233,0.25); }
.ship-row.ship-highlight { border-color: #f59e0b; box-shadow: 0 0 0 1px rgba(245,158,11,0.5); }
.anchor-row.selected { background: rgba(245,158,11,0.08); border-color: rgba(245,158,11,0.25); }
.outbound-row.selected { background: rgba(16,185,129,0.08); border-color: rgba(16,185,129,0.25); }
.sr-flag { font-size: 14px; flex-shrink: 0; }
.sr-info { flex: 1; min-width: 0; }
.sr-name { font-size: 12px; font-weight: 600; color: #e2e8f0; display: flex; align-items: center; gap: 5px; }
.sr-meta { font-size: 10px; color: #64748b; }
.sr-prog { height: 3px; background: rgba(255,255,255,0.07); border-radius: 2px; margin-top: 4px; overflow: hidden; }
.srp-bar { height: 100%; border-radius: 2px; transition: width 0.5s; }
.sr-right { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; flex-shrink: 0; }
.sr-status { font-size: 10px; font-weight: 600; }
.sr-pct { font-size: 10px; color: #475569; }
.sr-eta { font-size: 10px; color: #f59e0b; }
.dispatch-badge { font-size: 9px; background: rgba(245,158,11,0.2); color: #f59e0b; padding: 0 4px; border-radius: 3px; }

/* ── 地图 ── */
.map-panel { flex: 1; background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.06); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
.map-title-row { display: flex; align-items: center; justify-content: space-between; }
.map-title { font-size: 14px; font-weight: 600; color: #94a3b8; }
.map-live { display: flex; align-items: center; gap: 5px; font-size: 11px; color: #64748b; }
.live-dot { width: 7px; height: 7px; border-radius: 50%; background: #10b981; box-shadow: 0 0 6px #10b981; animation: lp 1.5s infinite; }
.ship-svg { width: 100%; border-radius: 8px; background: #040b14; }

/* ── 右侧详情 ── */
.detail-panel { width: 250px; flex-shrink: 0; display: flex; flex-direction: column; gap: 10px; overflow-y: auto; }
.no-select { color: #334155; font-size: 13px; text-align: center; margin-top: 60px; }
.detail-card { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); border-radius: 10px; padding: 12px; }
.dc-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.dc-name { font-size: 16px; font-weight: 700; color: #e2e8f0; }
.dc-actions { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; }

/* 航程进度 */
.voyage-progress { margin: 10px 0; background: rgba(255,255,255,0.03); border-radius: 8px; padding: 10px; }
.vp-ports { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.vp-port { font-size: 11px; color: #94a3b8; font-weight: 600; flex-shrink: 0; }
.vp-track { flex: 1; position: relative; height: 20px; }
.vpt-line { position: absolute; top: 50%; left: 0; right: 0; height: 2px; background: rgba(255,255,255,0.08); border-radius: 1px; transform: translateY(-50%); }
.vpt-fill { position: absolute; top: 50%; left: 0; height: 2px; border-radius: 1px; transform: translateY(-50%); transition: width 0.5s; }
.vpt-ship { position: absolute; top: 50%; font-size: 14px; transform: translate(-50%, -50%); }
.vp-pct { font-size: 11px; color: #64748b; text-align: right; }

/* 水文卡片 */
.hydro-card { background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.06); border-radius: 10px; padding: 10px; }
.hc-title { font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 8px; }
.hc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.hcg-item { display: flex; justify-content: space-between; padding: 5px 8px; background: rgba(255,255,255,0.02); border-radius: 4px; }
.hcg-k { font-size: 11px; color: #475569; }
.hcg-v { font-size: 11px; font-weight: 600; }

/* dispatch modal */
.dispatch-modal { display: flex; flex-direction: column; gap: 12px; }
.dm-ship { display: flex; align-items: center; gap: 8px; }
.dm-name { font-size: 16px; font-weight: 700; color: #e2e8f0; }
.dm-note { font-size: 12px; color: #64748b; background: rgba(245,158,11,0.06); border-radius: 6px; padding: 8px; display: flex; align-items: flex-start; gap: 6px; }

@keyframes lp { 0%,100%{opacity:1} 50%{opacity:0.3} }
</style>

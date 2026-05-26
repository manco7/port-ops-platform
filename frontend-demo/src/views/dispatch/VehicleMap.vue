<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  demoVehiclePool,
  dispatchVehicleStats,
  syncVehiclePoolToMapMarkers,
  getDispatchPlanById,
  dispatchPlanPath,
  dispatchMatchPath,
  rebuildShipVehicleNeeds,
} from '@/demo/dispatchStore'

const route = useRoute()
const router = useRouter()

type Condition = 'smooth' | 'moderate' | 'congested'
type VehicleType = 'container' | 'bulk' | 'dump' | 'special' | 'empty'

interface RoadSegment {
  id: string
  name: string
  type: 'apron' | 'main' | 'sub' | 'branch'
  x1: number; y1: number; x2: number; y2: number
  dir: 'H' | 'V'
  condition: Condition
  speed: number
  flow: number
  count: number
}

interface VehicleIcon {
  id: string
  type: VehicleType
  plateNo: string
  x: number
  y: number
  angle: number
  cargo: string
  speed: number
  destination: string
  poolId?: string
  planId?: string
  ship?: string
}

const conditionConfig: Record<Condition, { color: string; label: string; desc: string }> = {
  smooth:    { color: '#10b981', label: '畅通', desc: '通行顺畅' },
  moderate:  { color: '#f59e0b', label: '缓行', desc: '车速偏低' },
  congested: { color: '#ef4444', label: '拥堵', desc: '排队等待' },
}

const vehicleConfig: Record<VehicleType, { color: string; label: string; short: string }> = {
  container: { color: '#0ea5e9', label: '集装箱车', short: '箱' },
  bulk:      { color: '#f59e0b', label: '散货车',   short: '散' },
  dump:      { color: '#a78bfa', label: '泥头车',   short: '泥' },
  special:   { color: '#fb923c', label: '特种车',   short: '特' },
  empty:     { color: '#475569', label: '空车',     short: '空' },
}

const roads = ref<RoadSegment[]>([
  { id: 'R_APRON',   name: '前沿作业道路',   type: 'apron',  x1: 0,  y1: 25, x2: 100, y2: 25, dir: 'H', condition: 'moderate',  speed: 15, flow: 42, count: 8  },
  { id: 'R_MAIN_W',  name: '主干道（西段）', type: 'main',   x1: 0,  y1: 53, x2: 50,  y2: 53, dir: 'H', condition: 'congested', speed: 8,  flow: 85, count: 14 },
  { id: 'R_MAIN_E',  name: '主干道（东段）', type: 'main',   x1: 50, y1: 53, x2: 100, y2: 53, dir: 'H', condition: 'smooth',    speed: 28, flow: 32, count: 5  },
  { id: 'R_SUB',     name: '次干道',         type: 'sub',    x1: 0,  y1: 72, x2: 100, y2: 72, dir: 'H', condition: 'smooth',    speed: 32, flow: 18, count: 3  },
  { id: 'R_B1',      name: '1号支线',        type: 'branch', x1: 12, y1: 20, x2: 12,  y2: 88, dir: 'V', condition: 'smooth',    speed: 22, flow: 12, count: 2  },
  { id: 'R_B2',      name: '2号支线',        type: 'branch', x1: 30, y1: 20, x2: 30,  y2: 88, dir: 'V', condition: 'moderate',  speed: 14, flow: 24, count: 4  },
  { id: 'R_B3',      name: '3号支线',        type: 'branch', x1: 50, y1: 20, x2: 50,  y2: 88, dir: 'V', condition: 'congested', speed: 6,  flow: 56, count: 9  },
  { id: 'R_B4',      name: '4号支线',        type: 'branch', x1: 70, y1: 20, x2: 70,  y2: 88, dir: 'V', condition: 'smooth',    speed: 24, flow: 15, count: 3  },
  { id: 'R_B5',      name: '5号支线',        type: 'branch', x1: 88, y1: 20, x2: 88,  y2: 88, dir: 'V', condition: 'smooth',    speed: 26, flow: 10, count: 2  },
])

const vehicles = ref<VehicleIcon[]>([
  // 前沿道路 8辆
  { id: 'V01', type: 'container', plateNo: '粤B A1234', x: 6,  y: 25, angle: 0,   cargo: '集装箱×40HQ',  speed: 15, destination: 'B2泊位'  },
  { id: 'V02', type: 'bulk',      plateNo: '粤B B5678', x: 19, y: 25, angle: 180, cargo: '煤炭 38t',      speed: 12, destination: '1号泊位'  },
  { id: 'V03', type: 'empty',     plateNo: '粤B C9012', x: 34, y: 25, angle: 0,   cargo: '空车返程',      speed: 18, destination: '出闸'     },
  { id: 'V04', type: 'bulk',      plateNo: '粤B D3456', x: 50, y: 25, angle: 180, cargo: '铁矿石 42t',    speed: 14, destination: '4号泊位'  },
  { id: 'V05', type: 'container', plateNo: '粤B E7890', x: 64, y: 25, angle: 0,   cargo: '集装箱×20GP',  speed: 16, destination: '5号泊位'  },
  { id: 'V06', type: 'dump',      plateNo: '粤B F1111', x: 77, y: 25, angle: 0,   cargo: '废弃土 35m³',  speed: 10, destination: '出港'     },
  { id: 'V07', type: 'empty',     plateNo: '粤B F2222', x: 88, y: 25, angle: 180, cargo: '空车',          speed: 16, destination: '返回'     },
  { id: 'V08', type: 'special',   plateNo: '粤B F3333', x: 96, y: 25, angle: 0,   cargo: '超重件',        speed: 8,  destination: '仓库'     },
  // 主干道西段 14辆 (拥堵)
  { id: 'V09', type: 'container', plateNo: '粤B G0001', x: 3,  y: 53, angle: 0, cargo: '集装箱×40HQ',  speed: 6, destination: '堆场A区' },
  { id: 'V10', type: 'dump',      plateNo: '粤B G0002', x: 9,  y: 53, angle: 0, cargo: '废弃土 35m³',  speed: 5, destination: '出港'    },
  { id: 'V11', type: 'container', plateNo: '粤B G0003', x: 15, y: 53, angle: 0, cargo: '集装箱×20GP',  speed: 7, destination: '堆场B区' },
  { id: 'V12', type: 'dump',      plateNo: '粤B G0004', x: 21, y: 53, angle: 0, cargo: '废弃土 40m³',  speed: 5, destination: '出港'    },
  { id: 'V13', type: 'special',   plateNo: '粤B G0005', x: 27, y: 53, angle: 0, cargo: '超重大件',      speed: 4, destination: '仓库'    },
  { id: 'V14', type: 'bulk',      plateNo: '粤B G0006', x: 33, y: 53, angle: 0, cargo: '大豆 30t',      speed: 8, destination: '筒仓区'  },
  { id: 'V15', type: 'container', plateNo: '粤B G0007', x: 39, y: 53, angle: 0, cargo: '集装箱',         speed: 6, destination: '堆场A'   },
  { id: 'V16', type: 'dump',      plateNo: '粤B G0008', x: 45, y: 53, angle: 0, cargo: '废弃土',         speed: 5, destination: '出港'    },
  // 主干道东段 5辆 (畅通)
  { id: 'V17', type: 'empty',     plateNo: '粤B H0001', x: 57, y: 53, angle: 0,   cargo: '空车',          speed: 28, destination: '等待区' },
  { id: 'V18', type: 'container', plateNo: '粤B H0002', x: 68, y: 53, angle: 180, cargo: '集装箱×40HQ',  speed: 25, destination: '堆场A'  },
  { id: 'V19', type: 'bulk',      plateNo: '粤B H0003', x: 78, y: 53, angle: 0,   cargo: '铁矿石 38t',   speed: 30, destination: '散货场' },
  { id: 'V20', type: 'empty',     plateNo: '粤B H0004', x: 87, y: 53, angle: 180, cargo: '空车',          speed: 26, destination: '出闸'   },
  { id: 'V21', type: 'dump',      plateNo: '粤B H0005', x: 95, y: 53, angle: 0,   cargo: '废弃土 32m³',  speed: 28, destination: '出港'   },
  // 次干道 3辆
  { id: 'V22', type: 'dump',      plateNo: '粤B J0001', x: 18, y: 72, angle: 0,   cargo: '废弃土 38m³', speed: 32, destination: '港外弃土场' },
  { id: 'V23', type: 'empty',     plateNo: '粤B J0002', x: 55, y: 72, angle: 0,   cargo: '空车',         speed: 35, destination: '入港'      },
  { id: 'V24', type: 'container', plateNo: '粤B J0003', x: 80, y: 72, angle: 180, cargo: '集装箱×20',   speed: 30, destination: '堆场'      },
  // 1号支线 2辆
  { id: 'V25', type: 'container', plateNo: '粤B K0001', x: 12, y: 35, angle: 90,  cargo: '集装箱×20GP', speed: 22, destination: '堆场'  },
  { id: 'V26', type: 'empty',     plateNo: '粤B K0002', x: 12, y: 65, angle: 270, cargo: '空车',         speed: 20, destination: '出闸'  },
  // 2号支线 4辆
  { id: 'V27', type: 'bulk',      plateNo: '粤B L0001', x: 30, y: 30, angle: 90,  cargo: '煤炭 36t',    speed: 14, destination: '泊位'  },
  { id: 'V28', type: 'bulk',      plateNo: '粤B L0002', x: 30, y: 43, angle: 90,  cargo: '铁矿 40t',    speed: 12, destination: '散货场' },
  { id: 'V29', type: 'container', plateNo: '粤B L0003', x: 30, y: 60, angle: 270, cargo: '集装箱',       speed: 14, destination: '出闸'  },
  { id: 'V30', type: 'empty',     plateNo: '粤B L0004', x: 30, y: 74, angle: 270, cargo: '空车',         speed: 16, destination: '返回'  },
  // 3号支线 9辆 (拥堵)
  { id: 'V31', type: 'container', plateNo: '粤B M0001', x: 50, y: 22, angle: 90,  cargo: '集装箱',       speed: 5, destination: '堆场C' },
  { id: 'V32', type: 'dump',      plateNo: '粤B M0002', x: 50, y: 28, angle: 270, cargo: '废弃土',       speed: 4, destination: '出港'  },
  { id: 'V33', type: 'container', plateNo: '粤B M0003', x: 50, y: 34, angle: 90,  cargo: '集装箱',       speed: 6, destination: '堆场C' },
  { id: 'V34', type: 'dump',      plateNo: '粤B M0004', x: 50, y: 40, angle: 270, cargo: '废弃土',       speed: 4, destination: '出港'  },
  { id: 'V35', type: 'bulk',      plateNo: '粤B M0005', x: 50, y: 46, angle: 90,  cargo: '大豆 28t',    speed: 5, destination: '筒仓'  },
  { id: 'V36', type: 'container', plateNo: '粤B M0006', x: 50, y: 59, angle: 90,  cargo: '集装箱',       speed: 6, destination: '堆场'  },
  { id: 'V37', type: 'dump',      plateNo: '粤B M0007', x: 50, y: 65, angle: 270, cargo: '废弃土',       speed: 4, destination: '出港'  },
  // 4号支线 3辆
  { id: 'V38', type: 'special',   plateNo: '粤B N0001', x: 70, y: 30, angle: 90,  cargo: '超重设备',     speed: 22, destination: '仓库'  },
  { id: 'V39', type: 'bulk',      plateNo: '粤B N0002', x: 70, y: 45, angle: 270, cargo: '大豆 30t',    speed: 24, destination: '筒仓'  },
  { id: 'V40', type: 'empty',     plateNo: '粤B N0003', x: 70, y: 65, angle: 90,  cargo: '空车',         speed: 22, destination: '等待区' },
  // 5号支线 2辆
  { id: 'V41', type: 'container', plateNo: '粤B P0001', x: 88, y: 35, angle: 90,  cargo: '集装箱×20',   speed: 26, destination: '堆场'  },
  { id: 'V42', type: 'empty',     plateNo: '粤B P0002', x: 88, y: 65, angle: 270, cargo: '空车',         speed: 25, destination: '出闸'  },
])

const selectedVehicle = ref<VehicleIcon | null>(null)
const selectedRoad    = ref<RoadSegment | null>(null)

const highlightPlanId = computed(() => (route.query.planId as string) || '')
const highlightShip = computed(() => (route.query.ship as string) || '')

function refreshPoolLinkage() {
  syncVehiclePoolToMapMarkers(vehicles.value)
  if (highlightPlanId.value || highlightShip.value) {
    const hit = vehicles.value.find(
      v =>
        (highlightPlanId.value && v.planId === highlightPlanId.value) ||
        (highlightShip.value && v.ship === highlightShip.value),
    )
    if (hit) selectedVehicle.value = hit
  }
}

function isHighlighted(v: VehicleIcon) {
  if (highlightPlanId.value && v.planId === highlightPlanId.value) return true
  if (highlightShip.value && v.ship === highlightShip.value) return true
  return false
}

const linkedCount = computed(() => vehicles.value.filter(v => v.planId).length)
const highlightCount = computed(() => vehicles.value.filter(isHighlighted).length)

watch(() => [route.query.planId, route.query.ship], refreshPoolLinkage)
watch(demoVehiclePool, refreshPoolLinkage, { deep: true })

const typeCountsArr = computed(() =>
  (Object.keys(vehicleConfig) as VehicleType[]).map(k => ({
    key: k,
    ...vehicleConfig[k],
    count: vehicles.value.filter(v => v.type === k).length,
  }))
)
const totalVehicles  = computed(() => vehicles.value.length)
const congestionCount = computed(() => roads.value.filter(r => r.condition === 'congested').length)
const avgSpeed        = computed(() => (roads.value.reduce((s, r) => s + r.speed, 0) / roads.value.length).toFixed(1))
const totalFlow       = computed(() => roads.value.reduce((s, r) => s + r.flow, 0))

const alerts = ref([
  { id: 1, level: 'danger',  msg: '3号支线持续拥堵，排队9辆，建议疏导至4号支线', time: '07:28' },
  { id: 2, level: 'warning', msg: '主干道西段车流量达85辆/时，接近饱和',          time: '07:30' },
  { id: 3, level: 'warning', msg: '前沿道路缓行，集装箱装卸作业影响通行',         time: '07:32' },
  { id: 4, level: 'info',    msg: '2号支线临时限速，维修施工作业中',              time: '07:15' },
])

let updateTimer: ReturnType<typeof setInterval>
function updateTraffic() {
  roads.value.forEach(r => {
    r.speed = parseFloat(Math.max(3, Math.min(45, r.speed + (Math.random() - 0.5) * 4)).toFixed(1))
    r.flow  = Math.max(5, Math.min(100, r.flow + Math.round((Math.random() - 0.5) * 5)))
    r.count = Math.max(0, Math.min(15, r.count + Math.round((Math.random() - 0.5) * 1.5)))
    r.condition = r.speed < 10 ? 'congested' : r.speed < 20 ? 'moderate' : 'smooth'
  })
}
onMounted(() => {
  rebuildShipVehicleNeeds()
  refreshPoolLinkage()
  updateTimer = setInterval(updateTraffic, 3000)
})
onUnmounted(() => clearInterval(updateTimer))

function roadW(type: string) {
  return type === 'main' ? 5.5 : type === 'apron' ? 4 : type === 'sub' ? 3.5 : 2.2
}
</script>

<template>
  <div class="vm-page">
    <el-alert
      v-if="highlightPlanId || highlightShip"
      type="warning"
      :closable="false"
      show-icon
      class="vm-alert"
    >
      <template #title>
        已筛选调度任务：{{ highlightShip || getDispatchPlanById(highlightPlanId)?.ship?.ship || highlightPlanId }}
        （高亮 {{ highlightCount }} 辆）
        <el-button v-if="highlightPlanId" link type="primary" size="small" @click="router.push(dispatchPlanPath(highlightPlanId, 'vehicles'))">计划</el-button>
        <el-button link type="primary" size="small" @click="router.push(dispatchMatchPath(highlightPlanId, highlightShip))">匹配</el-button>
      </template>
    </el-alert>

    <el-alert v-else type="info" :closable="false" show-icon class="vm-alert">
      <template #title>
        车辆池联动：已关联计划 {{ linkedCount }} 辆 · 可用 {{ dispatchVehicleStats.available }} · 排队 {{ dispatchVehicleStats.queued }}
        <el-button link type="primary" size="small" @click="router.push('/dispatch/vehicle-ship-match')">车船匹配</el-button>
        <el-button link type="primary" size="small" @click="router.push('/dispatch/plan?tab=vehicles')">调度计划</el-button>
      </template>
    </el-alert>

    <!-- 顶部统计栏 -->
    <div class="stat-bar">
      <div v-for="s in typeCountsArr" :key="s.key" class="sb-item">
        <span class="sb-chip" :style="{ background: s.color + '30', border: '1px solid ' + s.color + '60', color: s.color }">{{ s.short }}</span>
        <span class="sb-val" :style="{ color: s.color }">{{ s.count }}</span>
        <span class="sb-lbl">{{ s.label }}</span>
      </div>
      <div class="sb-sep"></div>
      <div class="sb-kpi">
        <span class="sb-kpi-val">{{ totalVehicles }}</span>
        <span class="sb-kpi-lbl">港区总车辆</span>
      </div>
      <div class="sb-kpi">
        <span class="sb-kpi-val" :style="{ color: congestionCount > 2 ? '#ef4444' : '#10b981' }">{{ congestionCount }}</span>
        <span class="sb-kpi-lbl">拥堵路段</span>
      </div>
      <div class="sb-kpi">
        <span class="sb-kpi-val" style="color:#0ea5e9">{{ avgSpeed }}</span>
        <span class="sb-kpi-lbl">均速 km/h</span>
      </div>
      <div class="sb-kpi">
        <span class="sb-kpi-val" style="color:#f59e0b">{{ totalFlow }}</span>
        <span class="sb-kpi-lbl">流量 /h</span>
      </div>
    </div>

    <div class="vm-body">
      <!-- 地图区域 -->
      <div class="map-area">
        <div class="map-header">
          <span class="mh-title">港区交通实时态势图</span>
          <div class="cond-legend">
            <span v-for="(cfg, key) in conditionConfig" :key="key" class="cl-item">
              <span class="cl-seg" :style="{ background: cfg.color }"></span>{{ cfg.label }}
            </span>
            <span class="cl-item"><span class="cl-warn">⚠</span>拥堵点</span>
          </div>
        </div>

        <svg class="port-svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
          <!-- 海域 -->
          <rect x="0" y="0" width="100" height="18" fill="#050f1c"/>
          <path d="M0 14 Q25 12.5 50 14 Q75 15.5 100 14" fill="none" stroke="rgba(14,165,233,0.15)" stroke-width="0.5"/>
          <path d="M0 16 Q30 14.5 60 16 Q80 17 100 16" fill="none" stroke="rgba(14,165,233,0.08)" stroke-width="0.4"/>
          <text x="50" y="9" text-anchor="middle" fill="rgba(14,165,233,0.1)" font-size="3" font-style="italic">南  海</text>

          <!-- 泊位 -->
          <g v-for="(bx, bi) in [6, 18, 30, 46, 60, 74]" :key="bi">
            <rect :x="bx" y="12" width="10" height="6.5" rx="0.5"
              fill="rgba(14,165,233,0.18)" stroke="rgba(14,165,233,0.4)" stroke-width="0.3"/>
            <text :x="bx + 5" y="16.5" text-anchor="middle" fill="rgba(255,255,255,0.45)" font-size="1.8">B{{ bi+1 }}</text>
          </g>

          <!-- 码头壁 -->
          <rect x="0" y="19" width="100" height="1.5" fill="#162535"/>
          <!-- 陆地 -->
          <rect x="0" y="18" width="100" height="82" fill="#07101a"/>

          <!-- 集装箱堆场 -->
          <rect x="0.5" y="27" width="25" height="24" fill="rgba(14,165,233,0.04)" stroke="rgba(14,165,233,0.12)" stroke-width="0.3" rx="0.5"/>
          <text x="13" y="31.5" text-anchor="middle" fill="rgba(14,165,233,0.22)" font-size="2">集装箱堆场</text>
          <g v-for="yr in 4" :key="'cyr'+yr">
            <g v-for="xc in 5" :key="'cxc'+xc">
              <rect :x="1+(xc-1)*4.8" :y="33+(yr-1)*4.5" width="4" height="3.5" rx="0.2"
                fill="rgba(14,165,233,0.22)" stroke="rgba(14,165,233,0.1)" stroke-width="0.15"/>
            </g>
          </g>

          <!-- 散货堆场 -->
          <rect x="32" y="27" width="15" height="24" fill="rgba(245,158,11,0.04)" stroke="rgba(245,158,11,0.12)" stroke-width="0.3" rx="0.5"/>
          <text x="39.5" y="31.5" text-anchor="middle" fill="rgba(245,158,11,0.22)" font-size="2">散货堆场</text>
          <ellipse cx="37" cy="41" rx="3.8" ry="2.2" fill="rgba(245,158,11,0.2)"/>
          <ellipse cx="43" cy="40" rx="3.2" ry="2"   fill="rgba(239,68,68,0.15)"/>

          <!-- 筒仓区 -->
          <rect x="52" y="27" width="15" height="24" fill="rgba(99,102,241,0.04)" stroke="rgba(99,102,241,0.12)" stroke-width="0.3" rx="0.5"/>
          <text x="59.5" y="31.5" text-anchor="middle" fill="rgba(99,102,241,0.3)" font-size="2">筒仓区</text>
          <g v-for="si in 4" :key="'silo'+si">
            <circle :cx="53.5+(si-1)*3.5" cy="41" r="1.4" fill="rgba(99,102,241,0.22)" stroke="rgba(99,102,241,0.45)" stroke-width="0.25"/>
          </g>

          <!-- 中转仓库 -->
          <rect x="72" y="27" width="27.5" height="24" fill="rgba(148,163,184,0.03)" stroke="rgba(148,163,184,0.1)" stroke-width="0.3" rx="0.5"/>
          <text x="85.7" y="31.5" text-anchor="middle" fill="rgba(148,163,184,0.18)" font-size="2">中转仓库</text>
          <rect x="73" y="33" width="25" height="14" rx="0.5" fill="rgba(148,163,184,0.07)" stroke="rgba(148,163,184,0.12)" stroke-width="0.25"/>

          <!-- 场地租赁区 -->
          <rect x="0.5" y="55" width="28" height="15" fill="rgba(20,184,166,0.03)" stroke="rgba(20,184,166,0.1)" stroke-width="0.3" rx="0.5"/>
          <text x="14.5" y="61.5" text-anchor="middle" fill="rgba(20,184,166,0.22)" font-size="2">场地租赁区</text>

          <!-- 车辆等待区 -->
          <rect x="72" y="55" width="27.5" height="15" fill="rgba(245,158,11,0.04)" stroke="rgba(245,158,11,0.18)" stroke-width="0.3" rx="0.5"/>
          <text x="85.7" y="61.5" text-anchor="middle" fill="rgba(245,158,11,0.32)" font-size="2">车辆等待区</text>
          <g v-for="qi in 6" :key="'wq'+qi">
            <rect :x="73+(qi-1)*4.2" y="64" width="3.2" height="2" rx="0.3" fill="rgba(245,158,11,0.35)"/>
          </g>

          <!-- 闸口区 -->
          <rect x="0" y="89.5" width="100" height="10.5" fill="#040a10"/>
          <line x1="0" y1="89.5" x2="100" y2="89.5" stroke="#1e2d3d" stroke-width="0.5"/>
          <g v-for="(gate, gi) in [
            { x: 5,  label: '入1', open: true  },
            { x: 18, label: '入2', open: true  },
            { x: 33, label: '入3', open: false },
            { x: 54, label: '出1', open: true  },
            { x: 68, label: '出2', open: true  },
            { x: 82, label: '出3', open: true  },
          ]" :key="gi">
            <rect :x="gate.x" y="91" width="11" height="7.5" rx="0.5"
              :fill="gate.open ? 'rgba(16,185,129,0.1)' : 'rgba(100,116,139,0.06)'"
              :stroke="gate.open ? 'rgba(16,185,129,0.35)' : 'rgba(100,116,139,0.2)'"
              stroke-width="0.4"/>
            <text :x="gate.x+5.5" y="96" text-anchor="middle"
              :fill="gate.open ? '#10b981' : '#475569'" font-size="1.8">{{ gate.label }}</text>
          </g>

          <!-- 路基（深色底层） -->
          <g v-for="r in roads" :key="'rb-'+r.id">
            <line :x1="r.x1" :y1="r.y1" :x2="r.x2" :y2="r.y2"
              stroke="#0a1723" :stroke-width="roadW(r.type) + 2" stroke-linecap="round"/>
          </g>

          <!-- 路况着色层（核心可视化） -->
          <g v-for="r in roads" :key="'rc-'+r.id">
            <line :x1="r.x1" :y1="r.y1" :x2="r.x2" :y2="r.y2"
              :stroke="conditionConfig[r.condition].color"
              :stroke-width="roadW(r.type)"
              stroke-linecap="round"
              stroke-opacity="0.72"
              style="cursor:pointer"
              @click="selectedRoad = selectedRoad?.id === r.id ? null : r"
            />
          </g>

          <!-- 路段标注 -->
          <text x="1"  y="23.5" fill="rgba(148,163,184,0.28)" font-size="1.8">前沿作业道路</text>
          <text x="1"  y="51.5" fill="rgba(148,163,184,0.22)" font-size="1.8">主干道</text>
          <text x="1"  y="70.5" fill="rgba(148,163,184,0.18)" font-size="1.8">次干道</text>

          <!-- 方向箭头（静态指示） -->
          <g fill="none" stroke-width="0.5" opacity="0.45">
            <!-- 前沿道路 → 东 -->
            <path d="M15 24.3 L16.5 25 L15 25.7" :stroke="conditionConfig[roads[0].condition].color"/>
            <path d="M48 24.3 L49.5 25 L48 25.7" :stroke="conditionConfig[roads[0].condition].color"/>
            <path d="M72 24.3 L73.5 25 L72 25.7" :stroke="conditionConfig[roads[0].condition].color"/>
            <!-- 主干道西段 → 东 -->
            <path d="M10 52.3 L11.5 53 L10 53.7" :stroke="conditionConfig[roads[1].condition].color"/>
            <path d="M25 52.3 L26.5 53 L25 53.7" :stroke="conditionConfig[roads[1].condition].color"/>
            <path d="M40 52.3 L41.5 53 L40 53.7" :stroke="conditionConfig[roads[1].condition].color"/>
            <!-- 主干道东段 → 东 -->
            <path d="M63 52.3 L64.5 53 L63 53.7" :stroke="conditionConfig[roads[2].condition].color"/>
            <path d="M82 52.3 L83.5 53 L82 53.7" :stroke="conditionConfig[roads[2].condition].color"/>
            <!-- 次干道 → 东 -->
            <path d="M28 71.3 L29.5 72 L28 72.7" :stroke="conditionConfig[roads[3].condition].color"/>
            <path d="M65 71.3 L66.5 72 L65 72.7" :stroke="conditionConfig[roads[3].condition].color"/>
          </g>

          <!-- 选中路段高亮 -->
          <g v-if="selectedRoad">
            <line
              :x1="selectedRoad.x1" :y1="selectedRoad.y1"
              :x2="selectedRoad.x2" :y2="selectedRoad.y2"
              stroke="rgba(255,255,255,0.3)" :stroke-width="roadW(selectedRoad.type) + 3"
              stroke-linecap="round" pointer-events="none"
            />
          </g>

          <!-- 车辆图标 -->
          <g v-for="v in vehicles" :key="v.id">
            <g
              :transform="`translate(${v.x},${v.y}) rotate(${v.angle})`"
              style="cursor:pointer"
              @click="selectedVehicle = selectedVehicle?.id === v.id ? null : v"
            >
              <!-- 车身 -->
              <rect x="-2.2" y="-1.1" width="4.4" height="2.2" rx="0.5"
                :fill="vehicleConfig[v.type].color"
                :opacity="selectedVehicle && selectedVehicle.id !== v.id ? 0.55 : 0.9"
              />
              <!-- 驾驶室（前端矩形） -->
              <rect x="1" y="-0.9" width="1.1" height="1.8" rx="0.3"
                :fill="vehicleConfig[v.type].color"
                :opacity="selectedVehicle && selectedVehicle.id !== v.id ? 0.4 : 0.75"
              />
              <!-- 类型标签 -->
              <text x="-0.4" y="0.55" text-anchor="middle"
                fill="rgba(0,0,0,0.85)" font-size="1.4" font-weight="bold">{{ vehicleConfig[v.type].short }}</text>
            </g>
            <!-- 调度任务高亮 -->
            <circle
              v-if="isHighlighted(v)"
              :cx="v.x" :cy="v.y" r="3.2"
              fill="none" stroke="#f59e0b" stroke-width="0.55"
              pointer-events="none"
            />
            <!-- 选中光环 -->
            <circle
              v-if="selectedVehicle?.id === v.id"
              :cx="v.x" :cy="v.y" r="4"
              fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="0.4"
            />
          </g>

          <!-- 拥堵警告标记 -->
          <g v-for="r in roads.filter(r2 => r2.condition === 'congested')" :key="'cw-'+r.id">
            <text
              :x="r.dir === 'H' ? (r.x1 + r.x2) / 2 : r.x1 + 2.5"
              :y="r.dir === 'H' ? r.y1 - 1.8 : (r.y1 + r.y2) / 2 - 1.5"
              fill="#ef4444" font-size="3" text-anchor="middle" opacity="0.88"
            >⚠</text>
          </g>

          <!-- 指北针 -->
          <g transform="translate(95,7)">
            <circle cx="0" cy="0" r="3" fill="rgba(0,0,0,0.55)" stroke="rgba(255,255,255,0.12)" stroke-width="0.3"/>
            <path d="M0,-2.1 L0.75,0.9 L0,0.35 L-0.75,0.9 Z" fill="#ef4444"/>
            <path d="M0,2.1 L0.75,-0.9 L0,-0.35 L-0.75,-0.9 Z" fill="#94a3b8"/>
            <text x="0" y="-3" text-anchor="middle" fill="#e2e8f0" font-size="1.6">N</text>
          </g>
        </svg>

        <!-- 车型图例 -->
        <div class="vtype-legend">
          <span v-for="s in typeCountsArr" :key="s.key" class="vtl-item">
            <span class="vtl-box" :style="{ background: s.color }">{{ s.short }}</span>
            {{ s.label }}({{ s.count }})
          </span>
        </div>
      </div>

      <!-- 右侧分析面板 -->
      <div class="analysis-panel">

        <!-- 选中车辆详情 -->
        <transition name="fade-slide">
          <div v-if="selectedVehicle" class="ap-card sv-card">
            <div class="ap-card-title">
              <span>车辆详情</span>
              <span class="ap-close" @click="selectedVehicle = null">✕</span>
            </div>
            <div class="sv-plate">{{ selectedVehicle.plateNo }}</div>
            <el-tag
              :style="{
                background: vehicleConfig[selectedVehicle.type].color + '22',
                color: vehicleConfig[selectedVehicle.type].color,
                borderColor: 'transparent',
              }"
              size="small"
            >{{ vehicleConfig[selectedVehicle.type].label }}</el-tag>
            <div class="sv-rows">
              <div class="sv-row"><span>货物</span><span>{{ selectedVehicle.cargo }}</span></div>
              <div class="sv-row">
                <span>当前车速</span>
                <span :style="{ color: selectedVehicle.speed < 10 ? '#ef4444' : selectedVehicle.speed < 20 ? '#f59e0b' : '#10b981' }">
                  {{ selectedVehicle.speed }} km/h
                </span>
              </div>
              <div class="sv-row"><span>目的地</span><span>{{ selectedVehicle.destination }}</span></div>
              <div v-if="selectedVehicle.ship" class="sv-row"><span>关联船舶</span><span>{{ selectedVehicle.ship }}</span></div>
              <div v-if="selectedVehicle.planId" class="sv-row"><span>调度计划</span><span>{{ selectedVehicle.planId }}</span></div>
              <div v-if="selectedVehicle.planId" class="sv-actions">
                <el-button size="small" type="primary" plain @click="router.push(dispatchPlanPath(selectedVehicle.planId, 'vehicles'))">查看计划</el-button>
                <el-button size="small" plain @click="router.push(dispatchMatchPath(selectedVehicle.planId, selectedVehicle.ship))">车船匹配</el-button>
              </div>
            </div>
          </div>
        </transition>

        <!-- 选中路段详情 -->
        <transition name="fade-slide">
          <div v-if="selectedRoad" class="ap-card sr-card">
            <div class="ap-card-title">
              <span>路段详情</span>
              <span class="ap-close" @click="selectedRoad = null">✕</span>
            </div>
            <div class="sr-name-row">
              <span class="sr-rname">{{ selectedRoad.name }}</span>
              <el-tag
                :style="{
                  background: conditionConfig[selectedRoad.condition].color + '22',
                  color: conditionConfig[selectedRoad.condition].color,
                  borderColor: 'transparent',
                }"
                size="small"
              >{{ conditionConfig[selectedRoad.condition].label }}</el-tag>
            </div>
            <div class="sv-rows">
              <div class="sv-row">
                <span>平均车速</span>
                <span :style="{ color: conditionConfig[selectedRoad.condition].color }">{{ selectedRoad.speed.toFixed(1) }} km/h</span>
              </div>
              <div class="sv-row"><span>流量</span><span>{{ selectedRoad.flow }} 辆/h</span></div>
              <div class="sv-row"><span>在途车辆</span><span>{{ selectedRoad.count }} 辆</span></div>
            </div>
          </div>
        </transition>

        <!-- 路段状态列表 -->
        <div class="ap-section">
          <div class="ap-title">路段实时状态 <span class="ap-badge">实时</span></div>
          <div class="road-list">
            <div
              v-for="r in roads"
              :key="r.id"
              class="road-item"
              :class="{ 'ri-selected': selectedRoad?.id === r.id }"
              @click="selectedRoad = selectedRoad?.id === r.id ? null : r"
            >
              <div class="ri-cond-bar" :style="{ background: conditionConfig[r.condition].color }"></div>
              <div class="ri-info">
                <div class="ri-name">{{ r.name }}</div>
                <div class="ri-meta">
                  {{ r.count }}辆 &nbsp;·&nbsp;
                  {{ r.speed.toFixed(0) }} km/h &nbsp;·&nbsp;
                  {{ r.flow }} /h
                </div>
              </div>
              <span class="ri-status-text" :style="{ color: conditionConfig[r.condition].color }">
                {{ conditionConfig[r.condition].label }}
              </span>
            </div>
          </div>
        </div>

        <!-- 交通预警 -->
        <div class="ap-section">
          <div class="ap-title">交通预警</div>
          <div
            v-for="a in alerts"
            :key="a.id"
            class="alert-item"
            :class="'al-' + a.level"
          >
            <div class="al-dot"></div>
            <div class="al-body">
              <div class="al-msg">{{ a.msg }}</div>
              <div class="al-time">{{ a.time }}</div>
            </div>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>

<style scoped>
.vm-alert { margin-bottom: 10px; }
.sv-actions { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; }

.vm-page {
  background: #060c14;
  min-height: 100%;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: #e2e8f0;
}

/* ── 统计栏 ── */
.stat-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: 8px;
  padding: 8px 14px;
  flex-wrap: wrap;
}
.sb-item {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 0 12px;
  border-right: 1px solid rgba(255,255,255,0.06);
}
.sb-item:last-of-type { border-right: none; }
.sb-chip {
  width: 20px;
  height: 20px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 700;
}
.sb-val  { font-size: 20px; font-weight: 700; line-height: 1; }
.sb-lbl  { font-size: 11px; color: #64748b; }
.sb-sep  { width: 1px; height: 32px; background: rgba(255,255,255,0.08); margin: 0 8px; }
.sb-kpi  { display: flex; flex-direction: column; align-items: center; padding: 0 12px; border-right: 1px solid rgba(255,255,255,0.06); }
.sb-kpi:last-child { border-right: none; }
.sb-kpi-val { font-size: 20px; font-weight: 700; color: #e2e8f0; line-height: 1; }
.sb-kpi-lbl { font-size: 10px; color: #64748b; }

/* ── 主体布局 ── */
.vm-body { display: flex; gap: 10px; flex: 1; min-height: 0; }

/* ── 地图 ── */
.map-area {
  flex: 1;
  background: rgba(255,255,255,0.02);
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: 10px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.map-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.mh-title { font-size: 14px; font-weight: 600; color: #94a3b8; }
.cond-legend { display: flex; gap: 14px; }
.cl-item {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: #64748b;
}
.cl-seg {
  width: 22px;
  height: 4px;
  border-radius: 2px;
}
.cl-warn { font-size: 12px; color: #ef4444; }
.port-svg {
  width: 100%;
  border-radius: 8px;
  background: #040b14;
  border: 1px solid rgba(255,255,255,0.04);
}
.vtype-legend {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
}
.vtl-item {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: #64748b;
}
.vtl-box {
  width: 18px;
  height: 12px;
  border-radius: 3px;
  font-size: 9px;
  font-weight: 700;
  color: rgba(0,0,0,0.85);
  display: flex;
  align-items: center;
  justify-content: center;
}

/* ── 分析面板 ── */
.analysis-panel {
  width: 260px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
}
.ap-section { display: flex; flex-direction: column; gap: 6px; }
.ap-title {
  font-size: 12px;
  font-weight: 600;
  color: #64748b;
  display: flex;
  align-items: center;
  gap: 6px;
}
.ap-badge {
  font-size: 10px;
  background: rgba(16,185,129,0.15);
  color: #10b981;
  padding: 1px 5px;
  border-radius: 3px;
}

/* 卡片 */
.ap-card {
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 8px;
  padding: 10px;
}
.ap-card-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  font-weight: 600;
  color: #94a3b8;
  margin-bottom: 8px;
}
.ap-close {
  cursor: pointer;
  color: #475569;
  font-size: 12px;
}
.ap-close:hover { color: #e2e8f0; }
.sv-plate {
  font-size: 15px;
  font-weight: 700;
  color: #e2e8f0;
  margin-bottom: 5px;
}
.sv-rows { display: flex; flex-direction: column; gap: 4px; margin-top: 8px; }
.sv-row { display: flex; justify-content: space-between; font-size: 12px; }
.sv-row span:first-child { color: #64748b; }
.sv-row span:last-child  { color: #e2e8f0; font-weight: 500; }
.sr-name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
.sr-rname { font-size: 13px; font-weight: 600; color: #e2e8f0; }

/* 路段列表 */
.road-list { display: flex; flex-direction: column; gap: 3px; }
.road-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 6px;
  cursor: pointer;
  border: 1px solid transparent;
  transition: background 0.15s;
}
.road-item:hover { background: rgba(255,255,255,0.04); }
.road-item.ri-selected {
  background: rgba(255,255,255,0.05);
  border-color: rgba(255,255,255,0.1);
}
.ri-cond-bar {
  width: 3px;
  height: 28px;
  border-radius: 2px;
  flex-shrink: 0;
}
.ri-info { flex: 1; min-width: 0; }
.ri-name { font-size: 12px; font-weight: 500; color: #cbd5e1; }
.ri-meta { font-size: 10px; color: #475569; }
.ri-status-text { font-size: 11px; font-weight: 600; flex-shrink: 0; }

/* 预警 */
.alert-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 7px 8px;
  border-radius: 6px;
  border-left: 3px solid transparent;
}
.al-danger  { background: rgba(239,68,68,0.08);   border-left-color: #ef4444; }
.al-warning { background: rgba(245,158,11,0.08);  border-left-color: #f59e0b; }
.al-info    { background: rgba(100,116,139,0.08); border-left-color: #64748b; }
.al-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  margin-top: 3px;
  flex-shrink: 0;
}
.al-danger  .al-dot { background: #ef4444; }
.al-warning .al-dot { background: #f59e0b; }
.al-info    .al-dot { background: #64748b; }
.al-body { flex: 1; }
.al-msg  { font-size: 11px; color: #cbd5e1; line-height: 1.4; }
.al-time { font-size: 10px; color: #475569; margin-top: 2px; }

/* 过渡 */
.fade-slide-enter-active, .fade-slide-leave-active { transition: all 0.25s ease; }
.fade-slide-enter-from, .fade-slide-leave-to { opacity: 0; transform: translateY(-6px); }
</style>

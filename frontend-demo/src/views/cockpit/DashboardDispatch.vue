<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import {
  dispatchCockpitSummary,
  demoShipVehicleNeeds,
  dispatchMatchPath,
  dispatchPlanPath,
  rebuildShipVehicleNeeds,
} from '@/demo/dispatchStore'
import { demoWorkOrders } from '@/demo/store'
import { demoAlarms, demoUnhandledAlarmCount, shipProgressFromStore } from '@/demo/store'

const router = useRouter()

const vehicleFlowRef = ref<HTMLDivElement>()
const alarmTrendRef = ref<HTMLDivElement>()
let charts: echarts.ECharts[] = []
let refreshTimer: ReturnType<typeof setInterval>

const now = ref(new Date())

const berthDefs = [
  { id: 'B1', name: '1号泊位', ship: '港运1001', cargo: '煤炭卸船', crane: 3 },
  { id: 'B2', name: '2号泊位', ship: '海龙2003', cargo: '铁矿石卸船', crane: 4 },
  { id: 'B3', name: '3号泊位', ship: null as string | null, cargo: null as string | null, crane: 0 },
  { id: 'B4', name: '4号泊位', ship: '天洋0088', cargo: '大豆卸船', crane: 2 },
  { id: 'B5', name: '5号泊位', ship: null as string | null, cargo: null as string | null, crane: 0 },
  { id: 'B6', name: '6号泊位', ship: '振远3301', cargo: '集装箱装船', crane: 2 },
]

const berths = computed(() =>
  berthDefs.map(b => {
    if (!b.ship) {
      return { ...b, progress: 0, status: b.id === 'B5' ? 'MAINT' : 'FREE', vehicleGap: 0 }
    }
    const pct = shipProgressFromStore(b.ship) ?? 0
    const need = demoShipVehicleNeeds.value.find(n => n.ship === b.ship)
    const status = pct > 0 && pct < 20 ? 'BERTHING' : 'WORKING'
    return {
      ...b,
      progress: pct,
      status,
      vehicleGap: need ? Math.max(0, need.needVehicles - need.assignedVehicles) : 0,
    }
  }),
)

const vehicleStats = computed(() => {
  const s = dispatchCockpitSummary.value
  return [
    { label: '排队待入', value: s.queued + s.appointmentQueued, color: '#f59e0b', icon: '🚛', path: '/dispatch/vehicle' },
    { label: '港区作业', value: s.working + s.appointmentWorking, color: '#0ea5e9', icon: '⚙️', path: '/dispatch/vehicle-map' },
    { label: '车辆可用', value: s.available, color: '#6366f1', icon: '🅿️', path: '/dispatch/vehicle-ship-match' },
    { label: '待配船舶', value: s.unmatchedShips, color: '#ef4444', icon: '⚓', path: '/dispatch/vehicle-ship-match' },
  ]
})

const dispatchKpiStrip = computed(() => {
  const s = dispatchCockpitSummary.value
  return [
    { label: '执行中计划', value: s.executing, color: '#0ea5e9' },
    { label: '待审批', value: s.approved, color: '#6366f1' },
    { label: '计划配车', value: s.totalPlannedVehicles, color: '#10b981' },
    { label: '匹配批次', value: s.matchRecords, color: '#f59e0b' },
  ]
})

const workOrders = computed(() =>
  demoWorkOrders.value
    .filter(w => w.status === 'IN_PROGRESS' || w.status === 'PAUSED')
    .slice(0, 5)
    .map(w => ({
      id: w.no,
      area: w.berth,
      task: `${w.cargoType}${w.type === 'LOADING' ? '装船' : '卸船'}`,
      workers: w.team,
      progress: w.plannedTon > 0 ? Math.round((w.actualTon / w.plannedTon) * 100) : 0,
      priority: w.status === 'PAUSED' ? 'URGENT' : 'HIGH',
      startTime: w.startAt || '—',
      ship: w.ship,
    })),
)

const liveAlarms = computed(() =>
  demoAlarms.value
    .filter(a => a.status === 'UNHANDLED' || a.severity === 'HIGH')
    .slice(0, 5)
    .map(a => ({
      id: a.no,
      type: a.type.includes('帽') || a.type.includes('闯') ? '安全' : '视频',
      msg: `${a.location} · ${a.type}`,
      level: a.severity === 'HIGH' ? 'HIGH' : 'MED',
      time: a.alarmAt,
      handled: a.status !== 'UNHANDLED',
    })),
)

const urgentShipNeeds = computed(() =>
  demoShipVehicleNeeds.value.filter(n => n.urgency === 'HIGH' || n.assignedVehicles < n.needVehicles).slice(0, 4),
)

const hours = Array.from({ length: 12 }, (_, i) => `${String(i + 6).padStart(2, '0')}:00`)

function initCharts() {
  if (!vehicleFlowRef.value || !alarmTrendRef.value) return

  const inData = hours.map((_, i) => 10 + dispatchCockpitSummary.value.queued + Math.round(i * 2.5))
  const outData = inData.map(v => Math.max(5, v - 4))

  const vc = echarts.init(vehicleFlowRef.value)
  charts.push(vc)
  vc.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['进港', '出港'], top: 2, textStyle: { fontSize: 11, color: '#94a3b8' } },
    grid: { left: 32, right: 8, top: 30, bottom: 24 },
    xAxis: { type: 'category', data: hours, axisLabel: { fontSize: 10, color: '#64748b' }, axisLine: { lineStyle: { color: '#2d3748' } } },
    yAxis: { type: 'value', axisLabel: { fontSize: 10, color: '#64748b' }, splitLine: { lineStyle: { color: '#1e293b', type: 'dashed' } } },
    series: [
      { name: '进港', type: 'bar', data: inData, barMaxWidth: 14, itemStyle: { color: '#0ea5e9', borderRadius: [3, 3, 0, 0] } },
      { name: '出港', type: 'bar', data: outData, barMaxWidth: 14, itemStyle: { color: '#10b981', borderRadius: [3, 3, 0, 0] } },
    ],
  })

  const ac = echarts.init(alarmTrendRef.value)
  charts.push(ac)
  ac.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 32, right: 8, top: 20, bottom: 24 },
    xAxis: { type: 'category', data: hours, axisLabel: { fontSize: 10, color: '#64748b' }, axisLine: { lineStyle: { color: '#2d3748' } } },
    yAxis: { type: 'value', axisLabel: { fontSize: 10, color: '#64748b' }, splitLine: { lineStyle: { color: '#1e293b', type: 'dashed' } } },
    series: [{
      type: 'line', smooth: true,
      data: [0, 1, demoUnhandledAlarmCount.value, 2, 3, 2, 1, 2, 2, 1, 1, 2],
      lineStyle: { color: '#ef4444', width: 2 },
      itemStyle: { color: '#ef4444' },
      areaStyle: { color: 'rgba(239,68,68,0.15)' },
    }],
  })

  window.addEventListener('resize', () => charts.forEach(c => c.resize()))
}

function handleAlarm(id: string) {
  const a = demoAlarms.value.find(x => x.no === id)
  if (a && a.status === 'UNHANDLED') {
    router.push('/video/alarms')
  }
}

function goBerthShip(ship: string) {
  router.push(`/dispatch/ship-track?ship=${encodeURIComponent(ship)}`)
}

onMounted(() => {
  rebuildShipVehicleNeeds()
  initCharts()
  refreshTimer = setInterval(() => { now.value = new Date() }, 1000)
})
onUnmounted(() => {
  clearInterval(refreshTimer)
  charts.forEach(c => c.dispose())
})
</script>

<template>
  <div class="dispatch-page">
    <div class="dp-header">
      <div class="dp-title">
        <div class="dp-title-dot" />
        <span>调度中心</span>
        <span class="dp-sub">综合运营调度驾驶舱 · 与计划/匹配/进港同源</span>
      </div>
      <div class="dp-quick">
        <el-button size="small" @click="router.push('/dispatch/plan')">调度计划</el-button>
        <el-button size="small" @click="router.push('/dispatch/vehicle-ship-match')">车船匹配</el-button>
        <el-button size="small" @click="router.push('/dispatch/vehicle')">进港调度</el-button>
        <el-button size="small" @click="router.push('/dispatch/vehicle-map')">车辆地图</el-button>
      </div>
      <div class="dp-clock">{{ now.toLocaleTimeString('zh-CN', { hour12: false }) }}</div>
      <div class="dp-date">{{ now.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' }) }}</div>
    </div>

    <div class="dp-kpi-strip">
      <div v-for="k in dispatchKpiStrip" :key="k.label" class="dk-item">
        <span class="dk-val" :style="{ color: k.color }">{{ k.value }}</span>
        <span class="dk-lbl">{{ k.label }}</span>
      </div>
      <div v-if="dispatchCockpitSummary.unmatchedShips" class="dk-warn" @click="router.push('/dispatch/vehicle-ship-match')">
        {{ dispatchCockpitSummary.unmatchedShips }} 艘待配车 →
      </div>
    </div>

    <div v-if="urgentShipNeeds.length" class="ship-need-strip">
      <span class="sns-label">用车缺口</span>
      <div
        v-for="n in urgentShipNeeds"
        :key="n.id"
        class="sns-chip"
        @click="router.push(dispatchMatchPath(n.planId, n.ship))"
      >
        {{ n.ship }} {{ n.assignedVehicles }}/{{ n.needVehicles }}辆
      </div>
    </div>

    <div class="dp-body">
      <div class="dp-left">
        <div class="section-label">泊位实时状态</div>
        <div class="berth-grid">
          <div
            v-for="b in berths"
            :key="b.id"
            class="berth-card"
            :class="(b.status as string).toLowerCase()"
            @click="b.ship && goBerthShip(b.ship)"
          >
            <div class="bc-top">
              <span class="bc-name">{{ b.name }}</span>
              <span v-if="b.status === 'WORKING'" class="bc-status working">作业中</span>
              <span v-else-if="b.status === 'FREE'" class="bc-status free">空闲</span>
              <span v-else-if="b.status === 'BERTHING'" class="bc-status berthing">靠泊中</span>
              <span v-else class="bc-status maint">维修</span>
            </div>
            <template v-if="b.ship">
              <div class="bc-ship">{{ b.ship }}</div>
              <div class="bc-cargo">{{ b.cargo }}</div>
              <div class="bc-progress-wrap">
                <div class="bc-progress-bar">
                  <div class="bc-progress-fill" :style="{ width: b.progress + '%' }" />
                </div>
                <span class="bc-pct">{{ b.progress }}%</span>
              </div>
              <div class="bc-crane">🏗 {{ b.crane }} 台吊机</div>
              <div v-if="b.vehicleGap > 0" class="bc-gap">缺 {{ b.vehicleGap }} 辆车</div>
            </template>
            <div v-else class="bc-empty">{{ b.status === 'FREE' ? '可用' : '停用' }}</div>
          </div>
        </div>

        <div class="section-label" style="margin-top: 12px">在执行作业工单（store）</div>
        <div class="wo-list">
          <div
            v-for="wo in workOrders"
            :key="wo.id"
            class="wo-item"
            @click="router.push(`/operation/plan?ship=${encodeURIComponent(wo.ship)}`)"
          >
            <div class="wo-left">
              <span class="wo-priority" :class="wo.priority.toLowerCase()">{{ wo.priority === 'URGENT' ? '紧急' : wo.priority === 'HIGH' ? '高' : '普通' }}</span>
              <div>
                <div class="wo-task">{{ wo.task }}</div>
                <div class="wo-meta">{{ wo.area }} · {{ wo.workers }} · {{ wo.id }}</div>
              </div>
            </div>
            <div class="wo-right">
              <el-progress :percentage="wo.progress" :stroke-width="8" :color="wo.progress > 80 ? '#10b981' : '#0ea5e9'" :show-text="false" style="width: 100px" />
              <span class="wo-pct">{{ wo.progress }}%</span>
            </div>
          </div>
        </div>
      </div>

      <div class="dp-mid">
        <div class="section-label">车辆实时统计（dispatchStore）</div>
        <div class="vehicle-stats">
          <div
            v-for="vs in vehicleStats"
            :key="vs.label"
            class="vs-card"
            @click="router.push(vs.path)"
          >
            <div class="vs-icon">{{ vs.icon }}</div>
            <div class="vs-val" :style="{ color: vs.color }">{{ vs.value }}</div>
            <div class="vs-label">{{ vs.label }}</div>
          </div>
        </div>

        <div class="section-label" style="margin-top: 14px">今日车辆进出流量</div>
        <div class="dark-card">
          <div ref="vehicleFlowRef" style="height: 150px" />
        </div>

        <div class="section-label" style="margin-top: 10px">今日告警趋势</div>
        <div class="dark-card">
          <div ref="alarmTrendRef" style="height: 120px" />
        </div>
      </div>

      <div class="dp-right">
        <div class="section-label">实时告警（未处理 {{ demoUnhandledAlarmCount }} 条）</div>
        <div class="alarm-list">
          <div
            v-for="a in liveAlarms"
            :key="a.id"
            class="alarm-item"
            :class="[a.level.toLowerCase(), a.handled ? 'handled' : '']"
          >
            <div class="ai-dot" :class="{ pulse: !a.handled }" />
            <div class="ai-body">
              <div class="ai-msg">{{ a.msg }}</div>
              <div class="ai-meta">
                <span class="ai-type">{{ a.type }}</span>
                <span class="ai-time">{{ a.time }}</span>
              </div>
            </div>
            <el-button
              v-if="!a.handled"
              size="small"
              type="primary"
              link
              @click="handleAlarm(a.id)"
            >处理</el-button>
            <span v-else class="ai-done">✓</span>
          </div>
        </div>

        <div class="section-label" style="margin-top: 14px">设备在线状态</div>
        <div class="equip-summary">
          <div v-for="e in [{ name: '门吊/龙门吊', total: 12, online: 11 }, { name: '皮带机组', total: 8, online: 8 }, { name: '装船机', total: 4, online: 3 }, { name: '道闸系统', total: 10, online: 10 }]" :key="e.name" class="eq-item">
            <span class="eq-name">{{ e.name }}</span>
            <div class="eq-dots">
              <span v-for="i in e.total" :key="i" class="eq-dot" :class="i <= e.online ? 'on' : 'off'" />
            </div>
            <span class="eq-rate" :style="{ color: e.online === e.total ? '#10b981' : '#f59e0b' }">{{ e.online }}/{{ e.total }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dispatch-page { background: #0d1117; min-height: 100%; padding: 8px; display: flex; flex-direction: column; gap: 10px; color: #e2e8f0; }

.dp-header { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 10px 16px; background: rgba(255,255,255,0.04); border-radius: 8px; border: 1px solid rgba(255,255,255,0.06); }
.dp-title { display: flex; align-items: center; gap: 10px; font-size: 17px; font-weight: 700; color: #e2e8f0; flex: 1; min-width: 200px; }
.dp-title-dot { width: 8px; height: 8px; border-radius: 50%; background: #0ea5e9; box-shadow: 0 0 8px #0ea5e9; animation: pulse 2s infinite; }
.dp-sub { font-size: 12px; color: #64748b; font-weight: 400; }
.dp-quick { display: flex; gap: 6px; flex-wrap: wrap; }
.dp-clock { font-size: 22px; font-weight: 700; color: #0ea5e9; font-variant-numeric: tabular-nums; }
.dp-date { font-size: 12px; color: #64748b; }

.dp-kpi-strip {
  display: flex; align-items: center; gap: 20px; padding: 10px 16px;
  background: rgba(14,165,233,0.08); border-radius: 8px; border: 1px solid rgba(14,165,233,0.2);
}
.dk-item { text-align: center; }
.dk-val { font-size: 20px; font-weight: 700; display: block; }
.dk-lbl { font-size: 11px; color: #64748b; }
.dk-warn { margin-left: auto; font-size: 13px; color: #f59e0b; font-weight: 600; cursor: pointer; }

.ship-need-strip {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 8px 12px;
  background: rgba(245,158,11,0.1); border-radius: 6px; border: 1px solid rgba(245,158,11,0.25);
}
.sns-label { font-size: 12px; color: #f59e0b; font-weight: 600; }
.sns-chip {
  font-size: 12px; padding: 4px 10px; background: rgba(0,0,0,0.25); border-radius: 4px;
  cursor: pointer; color: #fde68a;
}
.sns-chip:hover { background: rgba(245,158,11,0.25); }

.dp-body { display: grid; grid-template-columns: 1fr 1fr 320px; gap: 12px; flex: 1; }

.section-label { font-size: 12px; color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px; }

.berth-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.berth-card { padding: 10px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.03); cursor: pointer; transition: border-color 0.15s; }
.berth-card:hover { border-color: rgba(14,165,233,0.4); }
.berth-card.working { border-color: rgba(14,165,233,0.3); }
.berth-card.berthing { border-color: rgba(245,158,11,0.3); }
.berth-card.maint { border-color: rgba(148,163,184,0.2); opacity: 0.6; }
.bc-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.bc-name { font-size: 12px; color: #94a3b8; }
.bc-status { font-size: 10px; padding: 1px 6px; border-radius: 4px; font-weight: 600; }
.bc-status.working { background: rgba(14,165,233,0.2); color: #0ea5e9; }
.bc-status.free { background: rgba(16,185,129,0.2); color: #10b981; }
.bc-status.berthing { background: rgba(245,158,11,0.2); color: #f59e0b; }
.bc-status.maint { background: rgba(148,163,184,0.15); color: #94a3b8; }
.bc-ship { font-size: 14px; font-weight: 700; color: #e2e8f0; margin-bottom: 2px; }
.bc-cargo { font-size: 11px; color: #64748b; margin-bottom: 6px; }
.bc-progress-wrap { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; }
.bc-progress-bar { flex: 1; height: 5px; background: rgba(255,255,255,0.08); border-radius: 3px; overflow: hidden; }
.bc-progress-fill { height: 100%; background: #0ea5e9; border-radius: 3px; transition: width 0.5s; }
.bc-pct { font-size: 11px; color: #0ea5e9; font-weight: 600; }
.bc-crane { font-size: 11px; color: #64748b; }
.bc-gap { font-size: 11px; color: #f59e0b; margin-top: 4px; }
.bc-empty { font-size: 14px; color: #475569; text-align: center; padding: 10px 0; }

.wo-list { display: flex; flex-direction: column; gap: 6px; }
.wo-item { display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; background: rgba(255,255,255,0.03); border-radius: 6px; border: 1px solid rgba(255,255,255,0.05); cursor: pointer; }
.wo-item:hover { border-color: rgba(14,165,233,0.3); }
.wo-left { display: flex; align-items: center; gap: 8px; }
.wo-priority { font-size: 10px; padding: 2px 6px; border-radius: 4px; font-weight: 700; flex-shrink: 0; }
.wo-priority.urgent { background: rgba(239,68,68,0.25); color: #fca5a5; }
.wo-priority.high { background: rgba(245,158,11,0.2); color: #fcd34d; }
.wo-priority.normal { background: rgba(148,163,184,0.15); color: #94a3b8; }
.wo-task { font-size: 13px; font-weight: 600; color: #e2e8f0; }
.wo-meta { font-size: 11px; color: #64748b; }
.wo-right { display: flex; align-items: center; gap: 6px; }
.wo-pct { font-size: 11px; color: #0ea5e9; font-weight: 600; }

.vehicle-stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
.vs-card { padding: 12px; background: rgba(255,255,255,0.03); border-radius: 8px; border: 1px solid rgba(255,255,255,0.05); text-align: center; cursor: pointer; transition: background 0.15s; }
.vs-card:hover { background: rgba(14,165,233,0.1); }
.vs-icon { font-size: 20px; margin-bottom: 4px; }
.vs-val { font-size: 24px; font-weight: 700; }
.vs-label { font-size: 11px; color: #64748b; margin-top: 2px; }

.dark-card { background: rgba(255,255,255,0.03); border-radius: 8px; border: 1px solid rgba(255,255,255,0.05); padding: 8px; }

.alarm-list { display: flex; flex-direction: column; gap: 6px; max-height: 280px; overflow-y: auto; }
.alarm-item { display: flex; align-items: flex-start; gap: 8px; padding: 8px 10px; background: rgba(255,255,255,0.03); border-radius: 6px; border: 1px solid rgba(255,255,255,0.05); }
.alarm-item.handled { opacity: 0.5; }
.alarm-item.high { border-left: 3px solid #ef4444; }
.alarm-item.med { border-left: 3px solid #f59e0b; }
.ai-dot { width: 8px; height: 8px; border-radius: 50%; background: #ef4444; margin-top: 4px; flex-shrink: 0; }
.ai-dot.pulse { animation: pulse 1.5s infinite; }
.ai-body { flex: 1; }
.ai-msg { font-size: 12px; color: #e2e8f0; line-height: 1.4; }
.ai-meta { display: flex; gap: 8px; margin-top: 3px; }
.ai-type { font-size: 10px; color: #64748b; }
.ai-time { font-size: 10px; color: #475569; }
.ai-done { color: #10b981; font-size: 14px; }

.equip-summary { display: flex; flex-direction: column; gap: 8px; }
.eq-item { display: flex; align-items: center; gap: 8px; padding: 6px 8px; background: rgba(255,255,255,0.03); border-radius: 6px; }
.eq-name { font-size: 12px; color: #94a3b8; width: 90px; flex-shrink: 0; }
.eq-dots { display: flex; gap: 3px; flex: 1; flex-wrap: wrap; }
.eq-dot { width: 8px; height: 8px; border-radius: 50%; }
.eq-dot.on { background: #10b981; }
.eq-dot.off { background: #334155; }
.eq-rate { font-size: 11px; font-weight: 600; }

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
</style>

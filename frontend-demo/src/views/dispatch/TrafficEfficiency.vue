<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const flowRef = ref<HTMLDivElement>()
const gateRef = ref<HTMLDivElement>()
let flowChart: echarts.ECharts | null = null
let gateChart: echarts.ECharts | null = null

// 实时交通数据
const trafficKpis = ref([
  { label: '当前进港速率', value: 42, unit: '辆/时', color: '#0ea5e9', status: 'NORMAL' },
  { label: '当前出港速率', value: 38, unit: '辆/时', color: '#10b981', status: 'NORMAL' },
  { label: '港内车辆', value: 86, unit: '辆', color: '#6366f1', status: 'NORMAL' },
  { label: '平均等待时长', value: 8.4, unit: '分钟', color: '#f59e0b', status: 'WARN' },
  { label: '拥堵指数', value: 3.2, unit: '/10', color: '#ef4444', status: 'NORMAL' },
  { label: '道路通行效率', value: 78, unit: '%', color: '#14b8a6', status: 'NORMAL' },
])

// 路段拥堵状态
const roadSections = ref([
  { id: 'R01', name: '主干道（入港方向）', length: '1.2km', status: 'NORMAL', speed: 28, queueLen: 3 },
  { id: 'R02', name: '主干道（出港方向）', length: '1.2km', status: 'NORMAL', speed: 32, queueLen: 0 },
  { id: 'R03', name: '堆场南路', length: '0.8km', status: 'CONGESTED', speed: 8, queueLen: 12 },
  { id: 'R04', name: '堆场北路', length: '0.8km', status: 'NORMAL', speed: 22, queueLen: 2 },
  { id: 'R05', name: '1号泊位道路', length: '0.5km', status: 'BUSY', speed: 14, queueLen: 7 },
  { id: 'R06', name: '2号泊位道路', length: '0.5km', status: 'BUSY', speed: 16, queueLen: 5 },
  { id: 'R07', name: '集装箱区道路', length: '0.6km', status: 'NORMAL', speed: 24, queueLen: 1 },
  { id: 'R08', name: '散货区道路', length: '0.7km', status: 'CONGESTED', speed: 6, queueLen: 18 },
])

// 道闸实时队列
const gateQueues = ref([
  { gate: '1号入闸', maxQueue: 20, currentQueue: 8, avgWait: 4.2, throughput: 42, status: 'NORMAL' },
  { gate: '2号入闸', maxQueue: 20, currentQueue: 14, avgWait: 9.8, throughput: 38, status: 'BUSY' },
  { gate: '3号入闸', maxQueue: 20, currentQueue: 0, avgWait: 0, throughput: 0, status: 'CLOSED' },
  { gate: '1号出闸', maxQueue: 15, currentQueue: 5, avgWait: 3.1, throughput: 48, status: 'NORMAL' },
  { gate: '2号出闸', maxQueue: 15, currentQueue: 2, avgWait: 1.8, throughput: 35, status: 'NORMAL' },
])

// 路线推荐
const routeRecommendations = ref([
  { from: '入港等待区', to: '1号泊位', recommend: '经主干道→泊位北路', distance: '1.8km', time: '5分钟', reason: '堆场南路拥堵', level: 'WARN' },
  { from: '入港等待区', to: '散货堆场', recommend: '经主干道→堆场北路', distance: '2.1km', time: '7分钟', reason: '散货区道路拥堵，绕行北路', level: 'WARN' },
  { from: '散货堆场', to: '出口', recommend: '经堆场北路→主干道出港', distance: '1.9km', time: '6分钟', reason: '正常路线', level: 'NORMAL' },
])

const hours = Array.from({ length: 12 }, (_, i) => `${String(i + 8).padStart(2, '0')}:00`)

function initFlowChart() {
  if (!flowRef.value) return
  flowChart = echarts.init(flowRef.value)
  flowChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['入港车辆', '出港车辆', '港内存量'], top: 4 },
    grid: { left: 48, right: 16, top: 44, bottom: 36 },
    xAxis: { type: 'category', data: hours, axisLabel: { fontSize: 11 } },
    yAxis: [
      { type: 'value', name: '辆/时', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
      { type: 'value', name: '港内总辆', axisLabel: { fontSize: 11 } },
    ],
    series: [
      { name: '入港车辆', type: 'bar', data: [18, 32, 45, 52, 48, 42, 38, 44, 50, 42, 38, 42], barMaxWidth: 20, itemStyle: { color: '#0ea5e9', borderRadius: [4, 4, 0, 0] } },
      { name: '出港车辆', type: 'bar', data: [12, 28, 40, 48, 44, 40, 36, 42, 46, 38, 35, 38], barMaxWidth: 20, itemStyle: { color: '#10b981', borderRadius: [4, 4, 0, 0] } },
      { name: '港内存量', type: 'line', yAxisIndex: 1, data: [42, 46, 51, 55, 59, 61, 63, 65, 69, 73, 76, 80], smooth: true, lineStyle: { color: '#f59e0b', width: 2 }, itemStyle: { color: '#f59e0b' }, symbol: 'none' },
    ],
  })
}

function initGateChart() {
  if (!gateRef.value) return
  gateChart = echarts.init(gateRef.value)
  gateChart.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 90, right: 16, top: 16, bottom: 36 },
    xAxis: { type: 'value', name: '当前队列(辆)', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
    yAxis: { type: 'category', data: gateQueues.value.map(g => g.gate), axisLabel: { fontSize: 11 } },
    series: [{
      type: 'bar',
      data: gateQueues.value.map(g => ({
        value: g.currentQueue,
        itemStyle: {
          color: g.status === 'CONGESTED' ? '#ef4444' : g.status === 'BUSY' ? '#f59e0b' : g.status === 'CLOSED' ? '#94a3b8' : '#10b981',
          borderRadius: [0, 4, 4, 0],
        },
      })),
      barMaxWidth: 22,
      label: { show: true, position: 'right', formatter: '{c} 辆', fontSize: 11 },
    }],
  })
}

let refreshTimer: ReturnType<typeof setInterval>

onMounted(() => {
  initFlowChart()
  initGateChart()
  refreshTimer = setInterval(() => {
    trafficKpis.value[0].value = 38 + Math.floor(Math.random() * 10)
    trafficKpis.value[1].value = 32 + Math.floor(Math.random() * 10)
    trafficKpis.value[2].value = 80 + Math.floor(Math.random() * 15)
  }, 4000)
  window.addEventListener('resize', () => { flowChart?.resize(); gateChart?.resize() })
})

onUnmounted(() => {
  clearInterval(refreshTimer)
  flowChart?.dispose()
  gateChart?.dispose()
})

const roadStatusConfig: Record<string, { label: string; color: string; bg: string }> = {
  NORMAL: { label: '畅通', color: '#10b981', bg: '#d1fae5' },
  BUSY: { label: '较忙', color: '#f59e0b', bg: '#fef3c7' },
  CONGESTED: { label: '拥堵', color: '#ef4444', bg: '#fee2e2' },
}
</script>

<template>
  <div class="page">
    <!-- KPI行 -->
    <div class="kpi-row">
      <div v-for="k in trafficKpis" :key="k.label" class="kpi-card">
        <div class="kpi-val" :style="{ color: k.color }">
          {{ k.value }}<span class="kpi-unit">{{ k.unit }}</span>
        </div>
        <div class="kpi-lbl">{{ k.label }}</div>
        <div v-if="k.status === 'WARN'" class="kpi-warn">注意</div>
      </div>
    </div>

    <!-- 路段 + 图表 -->
    <div class="mid-row">
      <!-- 路段拥堵 -->
      <div class="section-card road-card">
        <div class="section-title">路段实时状态</div>
        <div class="road-list">
          <div v-for="r in roadSections" :key="r.id" class="road-item">
            <div class="ri-left">
              <div
                class="ri-status-bar"
                :style="{ background: roadStatusConfig[r.status].color }"
              />
              <div>
                <div class="ri-name">{{ r.name }}</div>
                <div class="ri-meta">{{ r.length }} · {{ r.speed }}km/h</div>
              </div>
            </div>
            <div class="ri-right">
              <span
                class="ri-badge"
                :style="{ background: roadStatusConfig[r.status].bg, color: roadStatusConfig[r.status].color }"
              >
                {{ roadStatusConfig[r.status].label }}
              </span>
              <span v-if="r.queueLen > 0" class="ri-queue">排队 {{ r.queueLen }} 辆</span>
            </div>
          </div>
        </div>

        <div class="section-title" style="margin-top: 14px">路线推荐</div>
        <div class="route-list">
          <div
            v-for="r in routeRecommendations"
            :key="r.from"
            class="route-item"
            :class="{ warn: r.level === 'WARN' }"
          >
            <div class="route-path">
              <span class="rp-from">{{ r.from }}</span>
              <span class="rp-arrow">→</span>
              <span class="rp-to">{{ r.to }}</span>
            </div>
            <div class="route-recommend">
              <el-icon size="11"><Right /></el-icon>
              推荐：{{ r.recommend }}
            </div>
            <div class="route-meta">{{ r.distance }} · 约{{ r.time }} · {{ r.reason }}</div>
          </div>
        </div>
      </div>

      <!-- 图表区 -->
      <div class="chart-col">
        <div class="chart-card">
          <div class="chart-title">今日车流量（辆/小时）</div>
          <div ref="flowRef" style="height: 200px" />
        </div>
        <div class="chart-card">
          <div class="chart-title">道闸排队实况</div>
          <div ref="gateRef" style="height: 180px" />
          <div class="gate-detail">
            <div v-for="g in gateQueues" :key="g.gate" class="gd-item">
              <span class="gd-gate">{{ g.gate }}</span>
              <span class="gd-wait" :style="{ color: g.avgWait > 8 ? '#ef4444' : '#10b981' }">
                {{ g.avgWait > 0 ? `均等 ${g.avgWait}分` : '已关' }}
              </span>
              <span class="gd-thru">{{ g.throughput > 0 ? g.throughput + '辆/时' : '---' }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; display: flex; flex-direction: column; gap: 14px; }
.kpi-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; }
.kpi-card { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.kpi-val { font-size: 22px; font-weight: 700; }
.kpi-unit { font-size: 12px; font-weight: 400; margin-left: 2px; opacity: 0.7; }
.kpi-lbl { font-size: 12px; color: #909399; margin-top: 4px; }
.kpi-warn { font-size: 11px; color: #ef4444; margin-top: 2px; }

.mid-row { display: grid; grid-template-columns: 360px 1fr; gap: 14px; }
.section-card { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.section-title { font-size: 14px; font-weight: 600; color: #303133; margin-bottom: 10px; }

.road-list { display: flex; flex-direction: column; gap: 6px; }
.road-item { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; background: #f8fafc; border-radius: 6px; }
.ri-left { display: flex; align-items: center; gap: 8px; }
.ri-status-bar { width: 4px; height: 30px; border-radius: 2px; flex-shrink: 0; }
.ri-name { font-size: 13px; color: #303133; font-weight: 500; }
.ri-meta { font-size: 11px; color: #909399; }
.ri-right { display: flex; align-items: center; gap: 6px; }
.ri-badge { font-size: 11px; padding: 2px 8px; border-radius: 10px; font-weight: 500; }
.ri-queue { font-size: 11px; color: #f59e0b; }

.route-list { display: flex; flex-direction: column; gap: 6px; }
.route-item { padding: 8px 10px; background: #f0f9ff; border-radius: 6px; border-left: 3px solid #0ea5e9; }
.route-item.warn { background: #fffbeb; border-left-color: #f59e0b; }
.route-path { display: flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 500; color: #303133; margin-bottom: 2px; }
.rp-arrow { color: #94a3b8; }
.route-recommend { font-size: 12px; color: #0ea5e9; margin-bottom: 1px; display: flex; align-items: center; gap: 3px; }
.route-item.warn .route-recommend { color: #d97706; }
.route-meta { font-size: 11px; color: #94a3b8; }

.chart-col { display: flex; flex-direction: column; gap: 14px; }
.chart-card { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.chart-title { font-size: 14px; font-weight: 600; color: #303133; margin-bottom: 8px; }

.gate-detail { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin-top: 8px; }
.gd-item { text-align: center; padding: 6px; background: #f8fafc; border-radius: 6px; }
.gd-gate { font-size: 11px; color: #606266; display: block; margin-bottom: 2px; }
.gd-wait { font-size: 12px; font-weight: 600; display: block; }
.gd-thru { font-size: 10px; color: #94a3b8; display: block; margin-top: 1px; }
</style>

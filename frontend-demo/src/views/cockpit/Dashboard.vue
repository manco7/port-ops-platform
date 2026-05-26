<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

// ---- 实时时钟 ----
const now = ref('')
let clockTimer: ReturnType<typeof setInterval>

function updateClock() {
  const d = new Date()
  now.value = d.toLocaleString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  })
}

// ---- 统计数据 ----
const stats = ref([
  { label: '在港船舶', value: 4, unit: '艘', color: '#0ea5e9', icon: '🚢' },
  { label: '今日靠泊', value: 3, unit: '艘', color: '#10b981', icon: '⚓' },
  { label: '今日吞吐', value: 8240, unit: '吨', color: '#6366f1', icon: '📦' },
  { label: '排队车辆', value: 23, unit: '辆', color: '#f59e0b', icon: '🚛' },
  { label: '作业工单', value: 42, unit: '个', color: '#8b5cf6', icon: '📋' },
  { label: 'AI告警', value: 5, unit: '条', color: '#ef4444', icon: '🔔' },
  { label: '设备在线率', value: 94, unit: '%', color: '#14b8a6', icon: '📡' },
])

// ---- 泊位状态 ----
const berths = ref([
  { name: '1号泊位', ship: '港运1001', status: 'working', cargo: '煤炭', progress: 68 },
  { name: '2号泊位', ship: '海龙2003', status: 'working', cargo: '矿石', progress: 42 },
  { name: '3号泊位', ship: '---', status: 'idle', cargo: '---', progress: 0 },
  { name: '4号泊位', ship: '天洋0088', status: 'berthing', cargo: '粮食', progress: 15 },
  { name: '5号泊位', ship: '---', status: 'maintenance', cargo: '---', progress: 0 },
  { name: '6号泊位', ship: '振远3301', status: 'working', cargo: '集装箱', progress: 85 },
])

// ---- 告警列表 ----
const alarms = ref([
  { time: '22:51:03', type: '安全帽未佩戴', camera: 'CAM-YARD-03', severity: 'high' },
  { time: '22:49:17', type: '越界告警', camera: 'CAM-GATE-01', severity: 'high' },
  { time: '22:46:32', type: '车辆超速', camera: 'CAM-ROAD-02', severity: 'medium' },
  { time: '22:44:55', type: '堆场烟火检测', camera: 'CAM-YARD-01', severity: 'high' },
  { time: '22:40:11', type: '闯禁区告警', camera: 'CAM-DOCK-02', severity: 'medium' },
  { time: '22:37:44', type: '非机动车入港', camera: 'CAM-GATE-02', severity: 'low' },
])

// ---- 车辆排队 ----
const queueStats = ref([
  { area: '煤炭专用道', count: 8, color: '#f59e0b' },
  { area: '矿石专用道', count: 6, color: '#6366f1' },
  { area: '粮食通道', count: 4, color: '#10b981' },
  { area: '集装箱通道', count: 5, color: '#0ea5e9' },
])

// ---- ECharts refs ----
const throughputRef = ref<HTMLDivElement>()
const vehicleRef = ref<HTMLDivElement>()
const equipmentRef = ref<HTMLDivElement>()
let throughputChart: echarts.ECharts | null = null
let vehicleChart: echarts.ECharts | null = null
let equipmentChart: echarts.ECharts | null = null

function generateHourlyData() {
  const hours = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`)
  const data1 = [120, 90, 60, 45, 80, 150, 280, 420, 510, 490, 530, 480,
    460, 520, 560, 540, 510, 470, 420, 380, 310, 260, 200, 160]
  return { hours, data1 }
}

function initThroughputChart() {
  if (!throughputRef.value) return
  throughputChart = echarts.init(throughputRef.value, 'dark')
  const { hours, data1 } = generateHourlyData()
  throughputChart.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
    legend: {
      data: ['吞吐量(吨)'],
      textStyle: { color: '#94b8d8' },
      top: 4,
    },
    grid: { left: 48, right: 16, top: 40, bottom: 36 },
    xAxis: {
      type: 'category',
      data: hours,
      axisLine: { lineStyle: { color: '#1a3456' } },
      axisLabel: { color: '#94b8d8', fontSize: 11, interval: 3 },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#94b8d8', fontSize: 11 },
      splitLine: { lineStyle: { color: '#1a3456', type: 'dashed' } },
    },
    series: [
      {
        name: '吞吐量(吨)',
        type: 'line',
        data: data1,
        smooth: true,
        symbol: 'none',
        lineStyle: { width: 2, color: '#0ea5e9' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(14,165,233,0.4)' },
            { offset: 1, color: 'rgba(14,165,233,0)' },
          ]),
        },
      },
    ],
  })
}

function initVehicleChart() {
  if (!vehicleRef.value) return
  vehicleChart = echarts.init(vehicleRef.value, 'dark')
  vehicleChart.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    grid: { left: 80, right: 16, top: 20, bottom: 30 },
    xAxis: {
      type: 'value',
      axisLabel: { color: '#94b8d8', fontSize: 11 },
      splitLine: { lineStyle: { color: '#1a3456', type: 'dashed' } },
    },
    yAxis: {
      type: 'category',
      data: queueStats.value.map((q) => q.area),
      axisLabel: { color: '#94b8d8', fontSize: 11 },
      axisLine: { lineStyle: { color: '#1a3456' } },
    },
    series: [
      {
        type: 'bar',
        data: queueStats.value.map((q) => ({
          value: q.count,
          itemStyle: { color: q.color, borderRadius: [0, 4, 4, 0] },
        })),
        barMaxWidth: 20,
        label: { show: true, position: 'right', color: '#94b8d8' },
      },
    ],
  })
}

function initEquipmentChart() {
  if (!equipmentRef.value) return
  equipmentChart = echarts.init(equipmentRef.value, 'dark')
  equipmentChart.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item' },
    legend: {
      bottom: 4,
      textStyle: { color: '#94b8d8', fontSize: 11 },
      itemWidth: 10,
      itemHeight: 10,
    },
    series: [
      {
        type: 'pie',
        radius: ['50%', '75%'],
        center: ['50%', '42%'],
        avoidLabelOverlap: false,
        label: {
          show: true,
          position: 'center',
          formatter: '94%\n在线率',
          color: '#0ea5e9',
          fontSize: 14,
          fontWeight: 'bold',
          lineHeight: 20,
        },
        emphasis: { label: { show: true } },
        labelLine: { show: false },
        data: [
          { value: 94, name: '在线', itemStyle: { color: '#10b981' } },
          { value: 3, name: '离线', itemStyle: { color: '#ef4444' } },
          { value: 3, name: '故障', itemStyle: { color: '#f59e0b' } },
        ],
      },
    ],
  })
}

// ---- 实时刷新 ----
let refreshTimer: ReturnType<typeof setInterval>
function simulateRealtime() {
  stats.value[2].value = 8240 + Math.floor(Math.random() * 20)
  stats.value[3].value = 20 + Math.floor(Math.random() * 8)
  stats.value[5].value = Math.floor(Math.random() * 8)
}

onMounted(() => {
  updateClock()
  clockTimer = setInterval(updateClock, 1000)
  initThroughputChart()
  initVehicleChart()
  initEquipmentChart()
  refreshTimer = setInterval(simulateRealtime, 5000)

  window.addEventListener('resize', () => {
    throughputChart?.resize()
    vehicleChart?.resize()
    equipmentChart?.resize()
  })
})

onUnmounted(() => {
  clearInterval(clockTimer)
  clearInterval(refreshTimer)
  throughputChart?.dispose()
  vehicleChart?.dispose()
  equipmentChart?.dispose()
})

function berthStatusLabel(status: string) {
  const map: Record<string, string> = {
    working: '作业中',
    idle: '空闲',
    berthing: '靠泊中',
    maintenance: '维护',
  }
  return map[status] || status
}

function berthStatusColor(status: string) {
  const map: Record<string, string> = {
    working: '#10b981',
    idle: '#94b8d8',
    berthing: '#f59e0b',
    maintenance: '#ef4444',
  }
  return map[status] || '#94b8d8'
}

function alarmSeverityTag(severity: string) {
  const map: Record<string, 'danger' | 'warning' | 'info'> = {
    high: 'danger',
    medium: 'warning',
    low: 'info',
  }
  return map[severity] || 'info'
}
</script>

<template>
  <div class="cockpit">
    <!-- 顶部标题 -->
    <div class="cockpit-header">
      <div class="cockpit-title">
        <span class="dot" />
        港区运营驾驶舱
      </div>
      <div class="cockpit-time">{{ now }}</div>
    </div>

    <!-- 统计指标行 -->
    <div class="stats-row">
      <div v-for="s in stats" :key="s.label" class="stat-item">
        <div class="stat-icon">{{ s.icon }}</div>
        <div class="stat-body">
          <div class="stat-value" :style="{ color: s.color }">
            {{ s.value.toLocaleString() }}
            <span class="stat-unit">{{ s.unit }}</span>
          </div>
          <div class="stat-label">{{ s.label }}</div>
        </div>
      </div>
    </div>

    <!-- 第二行：吞吐量 + 泊位状态 + 告警 -->
    <div class="row-2">
      <div class="panel panel-throughput">
        <div class="panel-title">
          <span class="title-dot" style="background: #0ea5e9" />
          今日吞吐趋势（吨/小时）
        </div>
        <div ref="throughputRef" style="height: 220px" />
      </div>

      <div class="panel panel-berths">
        <div class="panel-title">
          <span class="title-dot" style="background: #10b981" />
          泊位实时状态
        </div>
        <div class="berth-list">
          <div v-for="b in berths" :key="b.name" class="berth-item">
            <div class="berth-name">{{ b.name }}</div>
            <div class="berth-info">
              <span class="berth-ship">{{ b.ship }}</span>
              <span v-if="b.cargo !== '---'" class="berth-cargo">{{ b.cargo }}</span>
            </div>
            <div class="berth-status-row">
              <span class="berth-status-dot" :style="{ background: berthStatusColor(b.status) }" />
              <span class="berth-status-text" :style="{ color: berthStatusColor(b.status) }">
                {{ berthStatusLabel(b.status) }}
              </span>
              <div v-if="b.progress > 0" class="berth-progress">
                <div
                  class="berth-progress-bar"
                  :style="{ width: b.progress + '%', background: berthStatusColor(b.status) }"
                />
                <span>{{ b.progress }}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="panel panel-alarms">
        <div class="panel-title">
          <span class="title-dot" style="background: #ef4444" />
          实时告警
          <el-tag size="small" type="danger" style="margin-left: auto">{{ alarms.length }}</el-tag>
        </div>
        <div class="alarm-list">
          <div v-for="a in alarms" :key="a.time + a.type" class="alarm-item">
            <el-tag :type="alarmSeverityTag(a.severity)" size="small" style="flex-shrink: 0">
              {{ a.severity === 'high' ? '高' : a.severity === 'medium' ? '中' : '低' }}
            </el-tag>
            <div class="alarm-body">
              <div class="alarm-type">{{ a.type }}</div>
              <div class="alarm-meta">{{ a.camera }} · {{ a.time }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 第三行：车辆队列 + 设备在线率 -->
    <div class="row-3">
      <div class="panel panel-vehicle">
        <div class="panel-title">
          <span class="title-dot" style="background: #f59e0b" />
          车辆排队分布
        </div>
        <div ref="vehicleRef" style="height: 180px" />
      </div>

      <div class="panel panel-equipment">
        <div class="panel-title">
          <span class="title-dot" style="background: #14b8a6" />
          设备在线率
        </div>
        <div ref="equipmentRef" style="height: 180px" />
      </div>

      <div class="panel panel-ops">
        <div class="panel-title">
          <span class="title-dot" style="background: #6366f1" />
          今日作业进度
        </div>
        <div class="ops-list">
          <div class="ops-item">
            <div class="ops-label">港运1001 (煤炭)</div>
            <el-progress :percentage="68" color="#0ea5e9" :stroke-width="10" />
          </div>
          <div class="ops-item">
            <div class="ops-label">海龙2003 (矿石)</div>
            <el-progress :percentage="42" color="#10b981" :stroke-width="10" />
          </div>
          <div class="ops-item">
            <div class="ops-label">振远3301 (集装箱)</div>
            <el-progress :percentage="85" color="#6366f1" :stroke-width="10" />
          </div>
          <div class="ops-item">
            <div class="ops-label">天洋0088 (粮食)</div>
            <el-progress :percentage="15" color="#f59e0b" :stroke-width="10" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cockpit {
  background: #060d1a;
  min-height: calc(100vh - 88px);
  border-radius: 8px;
  padding: 16px;
  color: #c0d8f0;
}

.cockpit-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.cockpit-title {
  font-size: 20px;
  font-weight: 700;
  color: #e0f2fe;
  display: flex;
  align-items: center;
  gap: 8px;
  letter-spacing: 2px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #0ea5e9;
  box-shadow: 0 0 10px #0ea5e9;
  animation: pulse 2s infinite;
  display: inline-block;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.cockpit-time {
  font-size: 13px;
  color: #94b8d8;
  font-variant-numeric: tabular-nums;
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 10px;
  margin-bottom: 14px;
}

.stat-item {
  background: #0d1d35;
  border: 1px solid #1a3456;
  border-radius: 8px;
  padding: 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  transition: border-color 0.2s;
}

.stat-item:hover {
  border-color: #0ea5e9;
}

.stat-icon {
  font-size: 22px;
  flex-shrink: 0;
}

.stat-value {
  font-size: 22px;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.stat-unit {
  font-size: 12px;
  font-weight: 400;
  opacity: 0.7;
  margin-left: 2px;
}

.stat-label {
  font-size: 11px;
  color: #94b8d8;
  margin-top: 4px;
}

.row-2 {
  display: grid;
  grid-template-columns: 5fr 4fr 3fr;
  gap: 12px;
  margin-bottom: 12px;
}

.row-3 {
  display: grid;
  grid-template-columns: 4fr 3fr 5fr;
  gap: 12px;
}

.panel {
  background: #0d1d35;
  border: 1px solid #1a3456;
  border-radius: 8px;
  padding: 14px;
}

.panel-title {
  font-size: 13px;
  font-weight: 600;
  color: #c0d8f0;
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
}

.title-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* 泊位 */
.berth-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.berth-item {
  background: #0a1628;
  border: 1px solid #1a3456;
  border-radius: 6px;
  padding: 8px 10px;
}

.berth-name {
  font-size: 12px;
  color: #94b8d8;
  margin-bottom: 2px;
}

.berth-info {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.berth-ship {
  font-size: 13px;
  font-weight: 600;
  color: #e0f2fe;
}

.berth-cargo {
  font-size: 11px;
  background: rgba(99, 102, 241, 0.2);
  color: #a5b4fc;
  padding: 1px 6px;
  border-radius: 10px;
}

.berth-status-row {
  display: flex;
  align-items: center;
  gap: 5px;
}

.berth-status-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
}

.berth-status-text {
  font-size: 11px;
}

.berth-progress {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1;
  margin-left: 6px;
}

.berth-progress-bar {
  height: 4px;
  border-radius: 2px;
  transition: width 0.5s;
}

.berth-progress span {
  font-size: 10px;
  color: #94b8d8;
  min-width: 28px;
}

/* 告警 */
.alarm-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 240px;
  overflow-y: auto;
}

.alarm-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 6px 8px;
  background: #0a1628;
  border-radius: 6px;
  border-left: 2px solid transparent;
}

.alarm-type {
  font-size: 12px;
  color: #e0f2fe;
  line-height: 1.4;
}

.alarm-meta {
  font-size: 11px;
  color: #94b8d8;
}

/* 作业进度 */
.ops-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 4px;
}

.ops-item {}

.ops-label {
  font-size: 12px;
  color: #94b8d8;
  margin-bottom: 4px;
}
</style>

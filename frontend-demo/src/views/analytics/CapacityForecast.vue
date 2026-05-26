<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const throughputRef = ref<HTMLDivElement>()
const berthRef = ref<HTMLDivElement>()
const congestionRef = ref<HTMLDivElement>()
let throughputChart: echarts.ECharts | null = null
let berthChart: echarts.ECharts | null = null
let congestionChart: echarts.ECharts | null = null

const forecastSummary = [
  { label: '今日预计吞吐', value: '9,800', unit: '吨', color: '#0ea5e9', badge: '预测值' },
  { label: '本周预计吞吐', value: '6.2', unit: '万吨', color: '#10b981', badge: '预测值' },
  { label: '当前拥堵指数', value: '3.2', unit: '/10', color: '#f59e0b', badge: '实时' },
  { label: '泊位综合占用率', value: '66.7', unit: '%', color: '#6366f1', badge: '实时' },
  { label: '预计等待时长', value: '2.4', unit: '小时', color: '#8b5cf6', badge: '预测值' },
]

const forecastRecords = [
  { model: '吞吐量预测', target: '今日', value: '9,800 吨', actual: '8,240 吨', accuracy: 92.4, status: 'RUNNING' },
  { model: '拥堵预测', target: '当前', value: '拥堵指数 3.2', actual: '实时', accuracy: 88.1, status: 'RUNNING' },
  { model: '泊位占用预测', target: '未来4小时', value: '占用率 72%', actual: '---', accuracy: 90.6, status: 'RUNNING' },
  { model: '作业时长预测', target: '港运1001', value: '预计10小时', actual: '已进行7.5h', accuracy: 85.3, status: 'RUNNING' },
  { model: '吞吐量预测', target: '05-24', value: '8,500 吨', actual: '8,320 吨', accuracy: 97.9, status: 'DONE' },
  { model: '拥堵预测', target: '05-24', value: '拥堵指数 4.1', actual: '3.8', accuracy: 92.7, status: 'DONE' },
]

const hours = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`)
const histActual = [0, 0, 0, 0, 0, 0, 280, 450, 580, 520, 540, 490, 460, 510, 560, 530, 480, 420, 380, 320, 260, 200, 160, 100]
const histForecast = [0, 0, 0, 0, 0, 0, 300, 430, 570, 540, 550, 500, 470, 520, 540, 520, 470, 430, 390, 330, 270, 210, 170, 110]
const futureStart = 19
const futureForecast = hours.map((_, i) => i >= futureStart ? [420, 350, 280, 220, 170][i - futureStart] || null : null)

function initThroughputChart() {
  if (!throughputRef.value) return
  throughputChart = echarts.init(throughputRef.value)
  throughputChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['实际吞吐', '预测吞吐', '未来预测'], top: 4 },
    grid: { left: 50, right: 16, top: 44, bottom: 36 },
    xAxis: { type: 'category', data: hours, axisLabel: { interval: 3, fontSize: 11 } },
    yAxis: { type: 'value', name: '吨/小时', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
    series: [
      {
        name: '实际吞吐',
        type: 'line',
        data: histActual,
        smooth: true,
        symbol: 'none',
        lineStyle: { color: '#0ea5e9', width: 2 },
        areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(14,165,233,0.3)' }, { offset: 1, color: 'rgba(14,165,233,0)' }]) },
      },
      {
        name: '预测吞吐',
        type: 'line',
        data: histForecast.map((v, i) => i < futureStart ? v : null),
        smooth: true,
        symbol: 'none',
        lineStyle: { color: '#10b981', width: 1.5, type: 'dashed' },
      },
      {
        name: '未来预测',
        type: 'line',
        data: futureForecast,
        smooth: true,
        symbol: 'circle',
        symbolSize: 5,
        lineStyle: { color: '#f59e0b', width: 2, type: 'dashed' },
        itemStyle: { color: '#f59e0b' },
        areaStyle: { color: 'rgba(245,158,11,0.1)' },
      },
    ],
  })
}

function initBerthChart() {
  if (!berthRef.value) return
  berthChart = echarts.init(berthRef.value)
  berthChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['已占用泊位', '预测占用'], top: 4 },
    grid: { left: 40, right: 16, top: 44, bottom: 36 },
    xAxis: { type: 'category', data: ['现在', '+2h', '+4h', '+6h', '+8h', '+12h', '+24h'], axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', max: 6, name: '泊位数', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
    series: [
      {
        name: '已占用泊位',
        type: 'bar',
        data: [4, 4, null, null, null, null, null],
        barMaxWidth: 32,
        itemStyle: { color: '#6366f1', borderRadius: [4, 4, 0, 0] },
      },
      {
        name: '预测占用',
        type: 'bar',
        data: [null, null, 5, 3, 4, 3, 2],
        barMaxWidth: 32,
        itemStyle: { color: 'rgba(99,102,241,0.4)', borderRadius: [4, 4, 0, 0] },
      },
    ],
  })
}

function initCongestionChart() {
  if (!congestionRef.value) return
  congestionChart = echarts.init(congestionRef.value)
  const futureHours = ['现在', '+1h', '+2h', '+3h', '+4h', '+5h', '+6h']
  congestionChart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 40, right: 16, top: 20, bottom: 36 },
    xAxis: { type: 'category', data: futureHours, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', max: 10, name: '拥堵指数', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
    visualMap: { show: false, pieces: [{ lte: 3, color: '#10b981' }, { gt: 3, lte: 6, color: '#f59e0b' }, { gt: 6, color: '#ef4444' }] },
    series: [{
      type: 'line',
      data: [3.2, 4.1, 5.8, 6.2, 4.9, 3.8, 3.1],
      smooth: true,
      symbol: 'circle',
      symbolSize: 7,
      lineStyle: { width: 2 },
      areaStyle: { opacity: 0.2 },
    }],
  })
}

onMounted(() => {
  initThroughputChart()
  initBerthChart()
  initCongestionChart()
  window.addEventListener('resize', () => {
    throughputChart?.resize()
    berthChart?.resize()
    congestionChart?.resize()
  })
})

onUnmounted(() => {
  throughputChart?.dispose()
  berthChart?.dispose()
  congestionChart?.dispose()
})
</script>

<template>
  <div class="page">
    <div class="kpi-row">
      <div v-for="s in forecastSummary" :key="s.label" class="kpi-card">
        <div class="kpi-top">
          <div class="kpi-val" :style="{ color: s.color }">{{ s.value }}<span class="kpi-unit">{{ s.unit }}</span></div>
          <el-tag size="small" type="info">{{ s.badge }}</el-tag>
        </div>
        <div class="kpi-lbl">{{ s.label }}</div>
      </div>
    </div>

    <div class="chart-card full" style="margin-bottom: 14px">
      <div class="chart-title">吞吐量预测（今日24小时）</div>
      <div ref="throughputRef" style="height: 240px" />
    </div>

    <div class="row-charts">
      <div class="chart-card">
        <div class="chart-title">泊位占用预测</div>
        <div ref="berthRef" style="height: 220px" />
      </div>
      <div class="chart-card">
        <div class="chart-title">拥堵指数预测（未来6小时）</div>
        <div ref="congestionRef" style="height: 220px" />
      </div>
      <div class="table-card-inner">
        <div class="chart-title">预测任务记录</div>
        <div v-for="r in forecastRecords" :key="r.model + r.target" class="forecast-row">
          <div class="fr-left">
            <el-tag :type="r.status === 'RUNNING' ? 'primary' : 'success'" size="small">{{ r.status === 'RUNNING' ? '运行中' : '已完成' }}</el-tag>
            <span class="fr-model">{{ r.model }}</span>
            <span class="fr-target">{{ r.target }}</span>
          </div>
          <div class="fr-right">
            <span class="fr-value">{{ r.value }}</span>
            <span class="fr-acc">准确率 {{ r.accuracy }}%</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.kpi-row { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin-bottom: 14px; }
.kpi-card { background: #fff; border-radius: 8px; padding: 14px 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.kpi-top { display: flex; justify-content: space-between; align-items: flex-start; }
.kpi-val { font-size: 22px; font-weight: 700; }
.kpi-unit { font-size: 12px; font-weight: 400; margin-left: 2px; opacity: 0.7; }
.kpi-lbl { font-size: 12px; color: #909399; margin-top: 4px; }
.chart-card { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); flex: 1; }
.chart-card.full { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.chart-title { font-size: 14px; font-weight: 600; color: #303133; margin-bottom: 8px; }
.row-charts { display: flex; gap: 14px; }
.table-card-inner { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); flex: 1; }
.forecast-row { padding: 8px 0; border-bottom: 1px solid #f0f0f0; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.fr-left { display: flex; align-items: center; gap: 6px; }
.fr-model { font-size: 13px; font-weight: 500; color: #303133; }
.fr-target { font-size: 11px; color: #909399; }
.fr-right { text-align: right; }
.fr-value { font-size: 12px; color: #0ea5e9; display: block; }
.fr-acc { font-size: 11px; color: #10b981; }
</style>

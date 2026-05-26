<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const efficiencyRef = ref<HTMLDivElement>()
const deviceRef = ref<HTMLDivElement>()
const yardRef = ref<HTMLDivElement>()
let efficiencyChart: echarts.ECharts | null = null
let deviceChart: echarts.ECharts | null = null
let yardChart: echarts.ECharts | null = null

const kpis = [
  { label: '设备综合效率(OEE)', value: '78.4', unit: '%', color: '#0ea5e9', trend: '+2.3%', up: true },
  { label: '装卸效率', value: '1,240', unit: '吨/小时', color: '#10b981', trend: '+5.1%', up: true },
  { label: '堆场周转率', value: '4.2', unit: '次/月', color: '#6366f1', trend: '-0.3', up: false },
  { label: '车辆作业效率', value: '86.2', unit: '%', color: '#f59e0b', trend: '+1.8%', up: true },
  { label: '泊位利用率', value: '72.5', unit: '%', color: '#14b8a6', trend: '+3.2%', up: true },
  { label: '单吨作业时长', value: '4.8', unit: '分钟', color: '#8b5cf6', trend: '-0.6', up: true },
]

const deviceTable = [
  { name: '1号门机', type: '门式起重机', utilization: 82, output: 1850, fault: 2.1, energy: 186 },
  { name: '2号门机', type: '门式起重机', utilization: 76, output: 1720, fault: 1.8, energy: 172 },
  { name: '3号门机', type: '门式起重机', utilization: 88, output: 2010, fault: 0.9, energy: 198 },
  { name: '1号装船机', type: '装船机', utilization: 70, output: 3200, fault: 3.2, energy: 310 },
  { name: '输送带A', type: '皮带输送机', utilization: 91, output: 5400, fault: 0.5, energy: 95 },
  { name: '抓斗1号', type: '抓斗起重机', utilization: 65, output: 980, fault: 4.1, energy: 142 },
]

const days = ['05-19', '05-20', '05-21', '05-22', '05-23', '05-24', '05-25']

function initEfficiencyChart() {
  if (!efficiencyRef.value) return
  efficiencyChart = echarts.init(efficiencyRef.value)
  efficiencyChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['装卸效率(吨/时)', '车辆效率(%)', '设备OEE(%)'], top: 4, textStyle: { fontSize: 12 } },
    grid: { left: 48, right: 16, top: 44, bottom: 36 },
    xAxis: { type: 'category', data: days, axisLabel: { fontSize: 12 } },
    yAxis: [
      { type: 'value', name: '吨/时', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
      { type: 'value', name: '%', max: 100, axisLabel: { fontSize: 11 } },
    ],
    series: [
      {
        name: '装卸效率(吨/时)',
        type: 'bar',
        data: [1180, 1220, 1095, 1310, 1285, 1240, 1260],
        barMaxWidth: 30,
        itemStyle: { color: '#0ea5e9', borderRadius: [4, 4, 0, 0] },
      },
      {
        name: '车辆效率(%)',
        type: 'line',
        yAxisIndex: 1,
        data: [82, 85, 79, 88, 86, 87, 86],
        smooth: true,
        symbol: 'circle',
        symbolSize: 5,
        lineStyle: { color: '#f59e0b', width: 2 },
        itemStyle: { color: '#f59e0b' },
      },
      {
        name: '设备OEE(%)',
        type: 'line',
        yAxisIndex: 1,
        data: [74, 77, 72, 80, 79, 78, 78],
        smooth: true,
        symbol: 'circle',
        symbolSize: 5,
        lineStyle: { color: '#10b981', width: 2 },
        itemStyle: { color: '#10b981' },
      },
    ],
  })
}

function initDeviceChart() {
  if (!deviceRef.value) return
  deviceChart = echarts.init(deviceRef.value)
  deviceChart.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 80, right: 16, top: 20, bottom: 30 },
    xAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%', fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
    yAxis: { type: 'category', data: deviceTable.map(d => d.name), axisLabel: { fontSize: 11 } },
    series: [{
      type: 'bar',
      data: deviceTable.map(d => ({
        value: d.utilization,
        itemStyle: {
          color: d.utilization >= 80 ? '#10b981' : d.utilization >= 65 ? '#f59e0b' : '#ef4444',
          borderRadius: [0, 4, 4, 0],
        },
      })),
      barMaxWidth: 20,
      label: { show: true, position: 'right', formatter: '{c}%', fontSize: 11 },
    }],
  })
}

function initYardChart() {
  if (!yardRef.value) return
  yardChart = echarts.init(yardRef.value)
  yardChart.setOption({
    tooltip: { trigger: 'item' },
    legend: { bottom: 4, textStyle: { fontSize: 11 }, itemWidth: 10, itemHeight: 10 },
    series: [{
      type: 'pie',
      radius: ['45%', '70%'],
      center: ['50%', '44%'],
      label: { formatter: '{b}\n{d}%', fontSize: 11 },
      data: [
        { name: '煤炭堆场', value: 68, itemStyle: { color: '#374151' } },
        { name: '矿石堆场', value: 82, itemStyle: { color: '#6b7280' } },
        { name: '粮食仓库', value: 55, itemStyle: { color: '#10b981' } },
        { name: '集装箱区', value: 74, itemStyle: { color: '#0ea5e9' } },
        { name: '空置', value: 30, itemStyle: { color: '#e5e7eb' } },
      ],
    }],
  })
}

onMounted(() => {
  initEfficiencyChart()
  initDeviceChart()
  initYardChart()
  window.addEventListener('resize', () => {
    efficiencyChart?.resize()
    deviceChart?.resize()
    yardChart?.resize()
  })
})

onUnmounted(() => {
  efficiencyChart?.dispose()
  deviceChart?.dispose()
  yardChart?.dispose()
})
</script>

<template>
  <div class="page">
    <!-- KPI行 -->
    <div class="kpi-row">
      <div v-for="k in kpis" :key="k.label" class="kpi-card">
        <div class="kpi-val" :style="{ color: k.color }">
          {{ k.value }}<span class="kpi-unit">{{ k.unit }}</span>
        </div>
        <div class="kpi-lbl">{{ k.label }}</div>
        <div class="kpi-trend" :class="k.up ? 'up' : 'down'">
          {{ k.up ? '▲' : '▼' }} {{ k.trend }}
        </div>
      </div>
    </div>

    <!-- 图表行1 -->
    <div class="row-charts">
      <div class="chart-card wide">
        <div class="chart-title">作业效率趋势（近7天）</div>
        <div ref="efficiencyRef" style="height: 260px" />
      </div>
      <div class="chart-card">
        <div class="chart-title">堆场占用率</div>
        <div ref="yardRef" style="height: 260px" />
      </div>
    </div>

    <!-- 设备效率表 -->
    <div class="table-card">
      <div class="table-header">
        <span class="table-title">设备效率明细</span>
        <el-date-picker size="small" type="daterange" value-format="YYYY-MM-DD" style="width: 220px" />
      </div>
      <div class="row-charts" style="margin-bottom: 12px">
        <div class="chart-card" style="flex: 1">
          <div class="chart-title">设备利用率</div>
          <div ref="deviceRef" style="height: 240px" />
        </div>
        <div style="flex: 2">
          <el-table :data="deviceTable" stripe size="small">
            <el-table-column prop="name" label="设备名称" />
            <el-table-column prop="type" label="类型" width="110" />
            <el-table-column label="利用率" width="120">
              <template #default="{ row }">
                <el-progress
                  :percentage="row.utilization"
                  :color="row.utilization >= 80 ? '#10b981' : row.utilization >= 65 ? '#f59e0b' : '#ef4444'"
                  :stroke-width="8"
                />
              </template>
            </el-table-column>
            <el-table-column label="产量(吨)" width="100">
              <template #default="{ row }">{{ row.output.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column label="故障率" width="80">
              <template #default="{ row }">
                <span :style="{ color: row.fault > 3 ? '#ef4444' : '#606266' }">{{ row.fault }}%</span>
              </template>
            </el-table-column>
            <el-table-column label="能耗(kWh)" prop="energy" width="90" />
          </el-table>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.kpi-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin-bottom: 14px; }
.kpi-card { background: #fff; border-radius: 8px; padding: 14px 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.kpi-val { font-size: 22px; font-weight: 700; line-height: 1; }
.kpi-unit { font-size: 12px; font-weight: 400; margin-left: 2px; opacity: 0.7; }
.kpi-lbl { font-size: 12px; color: #909399; margin-top: 4px; }
.kpi-trend { font-size: 11px; margin-top: 3px; }
.kpi-trend.up { color: #10b981; }
.kpi-trend.down { color: #ef4444; }
.row-charts { display: flex; gap: 14px; margin-bottom: 14px; }
.chart-card { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); flex: 1; }
.chart-card.wide { flex: 2; }
.chart-title { font-size: 14px; font-weight: 600; color: #303133; margin-bottom: 8px; }
.table-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.table-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.table-title { font-size: 15px; font-weight: 600; color: #303133; }
</style>

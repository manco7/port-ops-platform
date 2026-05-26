<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { demoGmStats, demoOperationCosts } from '@/demo/store'

const router = useRouter()

const contributionRef = ref<HTMLDivElement>()
const cargoRef = ref<HTMLDivElement>()
const revenueRef = ref<HTMLDivElement>()
let contributionChart: echarts.ECharts | null = null
let cargoChart: echarts.ECharts | null = null
let revenueChart: echarts.ECharts | null = null

const kpis = computed(() => {
  const g = demoGmStats.value
  const revenue = demoOperationCosts.value.reduce((s, c) => s + c.revenue, 0)
  const avgPrice = revenue / Math.max(demoOperationCosts.value.reduce((s, c) => s + c.ton, 0), 1)
  return [
    { label: '本月营业收入', value: g.revenueWan, unit: '万元', color: '#0ea5e9', change: '+12.3%', link: '/billing/settlement' },
    { label: '综合毛利率', value: String(g.margin), unit: '%', color: '#10b981', change: '+2.1pp', link: '/cost/analysis' },
    { label: '本月毛利润', value: g.profitWan, unit: '万元', color: '#6366f1', change: '+8.1%', link: '/cost/analysis' },
    { label: '平均单吨收入', value: String(Math.round(avgPrice)), unit: '元', color: '#f59e0b', change: '+2.4%', link: '/sales/freight-rates' },
    { label: '成本超标单', value: String(g.highRisk), unit: '票', color: '#ef4444', change: '需关注', link: '/cost/analysis' },
  ]
})

const months = ['01月', '02月', '03月', '04月', '05月']
const customerData = [
  { name: '华能电力', values: [420, 450, 480, 510, 520] },
  { name: '宝钢集团', values: [380, 360, 410, 430, 480] },
  { name: '招商局港口', values: [280, 310, 290, 340, 360] },
  { name: '中粮集团', values: [180, 200, 210, 190, 220] },
  { name: '其他', values: [340, 320, 360, 380, 760] },
]

function initContributionChart() {
  if (!contributionRef.value) return
  contributionChart = echarts.init(contributionRef.value)
  contributionChart.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { top: 4, data: customerData.map(c => c.name) },
    grid: { left: 48, right: 16, top: 44, bottom: 36 },
    xAxis: { type: 'category', data: months, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', name: '万元', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
    color: ['#0ea5e9', '#10b981', '#6366f1', '#f59e0b', '#94a3b8'],
    series: customerData.map(c => ({
      name: c.name,
      type: 'bar',
      stack: 'total',
      data: c.values,
      barMaxWidth: 40,
    })),
  })
}

function initCargoChart() {
  if (!cargoRef.value) return
  cargoChart = echarts.init(cargoRef.value)
  cargoChart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c}万元 ({d}%)' },
    legend: { bottom: 4, textStyle: { fontSize: 11 } },
    series: [{
      type: 'pie',
      radius: ['40%', '65%'],
      center: ['50%', '44%'],
      label: { show: false },
      data: [
        { name: '煤炭', value: 860, itemStyle: { color: '#374151' } },
        { name: '矿石', value: 720, itemStyle: { color: '#6b7280' } },
        { name: '集装箱', value: 430, itemStyle: { color: '#0ea5e9' } },
        { name: '粮食', value: 220, itemStyle: { color: '#10b981' } },
        { name: '其他', value: 110, itemStyle: { color: '#f59e0b' } },
      ],
    }],
  })
}

function initRevenueChart() {
  if (!revenueRef.value) return
  revenueChart = echarts.init(revenueRef.value)
  revenueChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['营业收入', '作业成本', '毛利润'], top: 4 },
    grid: { left: 50, right: 16, top: 44, bottom: 36 },
    xAxis: { type: 'category', data: months, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', name: '万元', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
    series: [
      { name: '营业收入', type: 'line', data: [1600, 1720, 1750, 2100, 2340], smooth: true, lineStyle: { color: '#0ea5e9', width: 2 }, itemStyle: { color: '#0ea5e9' }, areaStyle: { color: 'rgba(14,165,233,0.1)' } },
      { name: '作业成本', type: 'line', data: [950, 1020, 1050, 1260, 1380], smooth: true, lineStyle: { color: '#ef4444', width: 2 }, itemStyle: { color: '#ef4444' }, areaStyle: { color: 'rgba(239,68,68,0.1)' } },
      { name: '毛利润', type: 'bar', data: [650, 700, 700, 840, Number(demoGmStats.value.profitWan) * 100 || 960], barMaxWidth: 28, itemStyle: { color: '#10b981', borderRadius: [4, 4, 0, 0] } },
    ],
  })
}

onMounted(() => {
  initContributionChart()
  initCargoChart()
  initRevenueChart()
  window.addEventListener('resize', () => {
    contributionChart?.resize()
    cargoChart?.resize()
    revenueChart?.resize()
  })
})

onUnmounted(() => {
  contributionChart?.dispose()
  cargoChart?.dispose()
  revenueChart?.dispose()
})
</script>

<template>
  <div class="page">
    <div class="page-actions">
      <el-button size="small" plain @click="router.push('/sales/targets')">销售目标</el-button>
      <el-button size="small" plain @click="router.push('/cost/analysis')">成本分析</el-button>
      <el-button size="small" type="primary" plain @click="router.push('/cockpit/gm')">总经理驾驶舱</el-button>
    </div>
    <div class="kpi-row">
      <div
        v-for="k in kpis"
        :key="k.label"
        class="kpi-card kpi-click"
        @click="router.push(k.link)"
      >
        <div class="kpi-val" :style="{ color: k.color }">{{ k.value }}<span class="kpi-unit">{{ k.unit }}</span></div>
        <div class="kpi-lbl">{{ k.label }}</div>
        <div class="kpi-change">{{ k.change }}</div>
      </div>
    </div>

    <div class="chart-row">
      <div class="chart-card wide">
        <div class="chart-title">客户贡献分析（月度）</div>
        <div ref="contributionRef" style="height: 260px" />
      </div>
      <div class="chart-card">
        <div class="chart-title">货种利润占比</div>
        <div ref="cargoRef" style="height: 260px" />
      </div>
    </div>

    <div class="chart-card full" style="margin-top: 14px">
      <div class="chart-title">港区收入与成本趋势（万元）</div>
      <div ref="revenueRef" style="height: 240px" />
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.page-actions { display: flex; gap: 8px; margin-bottom: 12px; }
.kpi-click { cursor: pointer; }
.kpi-click:hover { box-shadow: 0 4px 12px rgba(14,165,233,0.12); }
.kpi-row { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin-bottom: 14px; }
.kpi-card { background: #fff; border-radius: 8px; padding: 14px 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.kpi-val { font-size: 22px; font-weight: 700; }
.kpi-unit { font-size: 12px; font-weight: 400; margin-left: 2px; opacity: 0.7; }
.kpi-lbl { font-size: 12px; color: #909399; margin-top: 4px; }
.kpi-change { font-size: 11px; color: #10b981; margin-top: 2px; }
.chart-row { display: flex; gap: 14px; }
.chart-card { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); flex: 1; }
.chart-card.wide { flex: 2; }
.chart-card.full { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.chart-title { font-size: 14px; font-weight: 600; color: #303133; margin-bottom: 8px; }
</style>

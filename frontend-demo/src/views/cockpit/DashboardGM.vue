<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { demoGmStats, demoOrders, demoOperationCosts } from '@/demo/store'

const router = useRouter()

const revenueRef = ref<HTMLDivElement>()
const throughputRef = ref<HTMLDivElement>()
const cargoMixRef = ref<HTMLDivElement>()
const profitTrendRef = ref<HTMLDivElement>()
let charts: echarts.ECharts[] = []

const now = ref(new Date())
let clockTimer: ReturnType<typeof setInterval>

const kpis = computed(() => {
  const g = demoGmStats.value
  return [
    { label: '本月营收', value: g.revenueWan, unit: '万元', change: '+12.4%', up: true, sub: '来自在册成本单营收合计', color: '#0ea5e9', link: '/billing/settlement', hint: '→ 结算管理' },
    { label: '本月吞吐量', value: g.throughputWan, unit: '万吨', change: '+8.2%', up: true, sub: `在途 ${g.activeShips} 艘`, color: '#10b981', link: '/cockpit/kanban', hint: '→ 业务看板' },
    { label: '集装箱量', value: String(g.teu), unit: 'TEU', change: '+15.3%', up: true, sub: '与成本单作业量同步', color: '#6366f1', link: '/cargo/container', hint: '→ 集装箱业务' },
    { label: '综合毛利率', value: String(g.margin), unit: '%', change: '+2.1pp', up: true, sub: `毛利 ${g.profitWan} 万 · ${g.highRisk} 票超标`, color: '#f59e0b', link: '/cost/analysis', hint: '→ 成本分析/单票毛利' },
    { label: '在港船舶', value: String(g.activeShips), unit: '艘', change: '作业中', up: true, sub: `${demoOrders.value.filter(o => o.stage === 1).length} 艘锚地等候`, color: '#14b8a6', link: '/dispatch/ship', hint: '→ 船舶协同' },
    { label: '安全生产', value: '186', unit: '天', change: '无事故', up: true, sub: '目标全年无事故', color: '#a855f7', link: '/safety/center', hint: '→ 安全管理' },
  ]
})

const months = ['1月', '2月', '3月', '4月', '5月']

const businessAlerts = computed(() => {
  const list: { level: string; icon: string; text: string; time: string }[] = []
  const over = demoOperationCosts.value.filter(c => c.costPerTon > c.standardCostPerTon)
  for (const c of over.slice(0, 2)) {
    list.push({ level: 'warning', icon: 'WarningFilled', text: `${c.ship} 单吨成本 ${c.costPerTon} 元超标准，毛利承压`, time: '成本预警' })
  }
  list.push({ level: 'info', icon: 'InfoFilled', text: `在途业务 ${demoOrders.value.filter(o => o.stage < 8).length} 笔，看板推进可联动工单与结算`, time: '今天' })
  list.push({ level: 'success', icon: 'CircleCheckFilled', text: '华钢集团长协合同已签订，3年期共3.6亿元', time: '今天' })
  return list
})

const customerTop5 = ref([
  { name: '华钢集团', revenue: 820, share: 24.9, up: true },
  { name: '北方能源', revenue: 560, share: 17.0, up: true },
  { name: '粮贸公司', revenue: 380, share: 11.6, up: false },
  { name: '南华货运', revenue: 290, share: 8.8, up: true },
  { name: '海外进出口', revenue: 210, share: 6.4, up: false },
])

function initCharts() {
  if (!revenueRef.value || !throughputRef.value || !cargoMixRef.value || !profitTrendRef.value) return

  const revenueChart = echarts.init(revenueRef.value)
  charts.push(revenueChart)
  revenueChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['实际营收', '目标'], top: 4, textStyle: { fontSize: 11 } },
    grid: { left: 44, right: 16, top: 40, bottom: 30 },
    xAxis: { type: 'category', data: months, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', name: '万元', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
    series: [
      { name: '实际营收', type: 'bar', data: [2640, 2480, 2890, 3040, 3286], barMaxWidth: 30, itemStyle: { color: '#0ea5e9', borderRadius: [4, 4, 0, 0] } },
      { name: '目标', type: 'line', data: [2800, 2800, 3000, 3000, 3400], lineStyle: { type: 'dashed', color: '#f59e0b' }, itemStyle: { color: '#f59e0b' }, symbol: 'circle', symbolSize: 5 },
    ],
  })

  const throughputChart = echarts.init(throughputRef.value)
  charts.push(throughputChart)
  throughputChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['散杂货(万吨)', '集装箱(千TEU)'], top: 4, textStyle: { fontSize: 11 } },
    grid: { left: 44, right: 16, top: 40, bottom: 30 },
    xAxis: { type: 'category', data: months, axisLabel: { fontSize: 11 } },
    yAxis: [
      { type: 'value', name: '万吨', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
      { type: 'value', name: '千TEU', axisLabel: { fontSize: 11 } },
    ],
    series: [
      { name: '散杂货(万吨)', type: 'bar', stack: 'volume', data: [36, 34, 42, 44, 48], barMaxWidth: 30, itemStyle: { color: '#6366f1', borderRadius: [4, 4, 0, 0] } },
      { name: '集装箱(千TEU)', type: 'line', yAxisIndex: 1, data: [4.2, 4.8, 5.6, 6.0, 6.84], smooth: true, lineStyle: { color: '#10b981', width: 2 }, itemStyle: { color: '#10b981' }, areaStyle: { color: 'rgba(16,185,129,0.1)' } },
    ],
  })

  const cargoMixChart = echarts.init(cargoMixRef.value)
  charts.push(cargoMixChart)
  cargoMixChart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c}% ({d}%)' },
    legend: { orient: 'vertical', left: 8, top: 'center', textStyle: { fontSize: 11 } },
    series: [{
      type: 'pie', radius: ['48%', '72%'], center: ['64%', '50%'],
      data: [
        { name: '铁矿石', value: 38, itemStyle: { color: '#ef4444' } },
        { name: '煤炭', value: 22, itemStyle: { color: '#374151' } },
        { name: '集装箱', value: 18, itemStyle: { color: '#0ea5e9' } },
        { name: '粮食', value: 12, itemStyle: { color: '#f59e0b' } },
        { name: '其他', value: 10, itemStyle: { color: '#94a3b8' } },
      ],
      label: { fontSize: 11 },
    }],
  })

  const profitChart = echarts.init(profitTrendRef.value)
  charts.push(profitChart)
  profitChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['毛利率', '净利率'], top: 4, textStyle: { fontSize: 11 } },
    grid: { left: 44, right: 16, top: 40, bottom: 30 },
    xAxis: { type: 'category', data: months, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', name: '%', max: 40, axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
    series: [
      { name: '毛利率', type: 'line', data: [26.1, 25.8, 27.4, 27.9, demoGmStats.value.margin], smooth: true, lineStyle: { color: '#10b981', width: 2 }, itemStyle: { color: '#10b981' }, areaStyle: { color: 'rgba(16,185,129,0.08)' } },
      { name: '净利率', type: 'line', data: [12.2, 11.8, 13.1, 13.6, 14.2], smooth: true, lineStyle: { color: '#0ea5e9', width: 2 }, itemStyle: { color: '#0ea5e9' }, areaStyle: { color: 'rgba(14,165,233,0.08)' } },
    ],
  })

  window.addEventListener('resize', () => charts.forEach(c => c.resize()))
}

const gmSyncBanner = ref('')

onMounted(() => {
  initCharts()
  clockTimer = setInterval(() => { now.value = new Date() }, 1000)
  try {
    const raw = sessionStorage.getItem('portops_gm_cost_sync')
    if (raw) {
      const s = JSON.parse(raw)
      gmSyncBanner.value = `成本中心已同步：营收 ${s.revenueWan} 万，毛利率 ${s.margin}%`
    }
  } catch { /* ignore */ }
})
onUnmounted(() => {
  clearInterval(clockTimer)
  charts.forEach(c => c.dispose())
})
</script>

<template>
  <div class="gm-page">
    <!-- 标题栏 -->
    <div class="gm-header">
      <div class="gm-title">
        <el-icon size="20" color="#0ea5e9"><Trophy /></el-icon>
        <span>总经理驾驶舱</span>
        <span class="gm-subtitle">经营决策综合分析平台</span>
      </div>
      <div class="gm-header-right">
        <el-button size="small" plain @click="router.push('/cockpit/kanban')">业务看板</el-button>
        <el-button size="small" plain @click="router.push('/cost/analysis')">成本分析</el-button>
        <el-button size="small" type="primary" plain @click="router.push('/cost/analysis?tab=profit')">单票毛利</el-button>
        <span class="gm-clock">
          {{ now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }) }}
          &nbsp;{{ now.toLocaleTimeString('zh-CN') }}
        </span>
      </div>
    </div>

    <el-alert v-if="gmSyncBanner" type="success" :title="gmSyncBanner" :closable="true" show-icon @close="gmSyncBanner = ''" />

    <!-- KPI 行（可点击下钻） -->
    <div class="kpi-row">
      <div
        v-for="k in kpis" :key="k.label"
        class="kpi-card kpi-clickable"
        @click="router.push(k.link)"
        :title="k.hint"
      >
        <div class="kc-top">
          <span class="kc-label">{{ k.label }}</span>
          <span class="kc-change" :class="k.up ? 'up' : 'down'">{{ k.change }}</span>
        </div>
        <div class="kc-val" :style="{ color: k.color }">
          {{ k.value }}<span class="kc-unit">{{ k.unit }}</span>
        </div>
        <div class="kc-sub">{{ k.sub }}</div>
        <div class="kc-hint">{{ k.hint }}</div>
      </div>
    </div>

    <!-- 主内容区 -->
    <div class="gm-main">
      <!-- 左列: 图表 -->
      <div class="chart-col">
        <div class="chart-card">
          <div class="chart-header">月度营收趋势（万元）</div>
          <div ref="revenueRef" style="height: 180px" />
        </div>
        <div class="chart-card">
          <div class="chart-header">吞吐量构成趋势</div>
          <div ref="throughputRef" style="height: 180px" />
        </div>
      </div>

      <!-- 中列: 货种+客户 -->
      <div class="mid-col">
        <div class="chart-card">
          <div class="chart-header">货种结构（本月）</div>
          <div ref="cargoMixRef" style="height: 168px" />
        </div>
        <div class="chart-card">
          <div class="chart-header">TOP5客户贡献（万元）</div>
          <div class="customer-list">
            <div v-for="(c, i) in customerTop5" :key="c.name" class="cl-item">
              <span class="cl-rank" :class="`rank-${i + 1}`">{{ i + 1 }}</span>
              <span class="cl-name">{{ c.name }}</span>
              <div class="cl-bar-bg">
                <div class="cl-bar-fill" :style="{ width: (c.revenue / 820 * 100) + '%' }" />
              </div>
              <span class="cl-rev">{{ c.revenue }}</span>
              <span class="cl-share" :class="c.up ? 'up' : 'down'">{{ c.share }}%</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 右列: 利润+预警 -->
      <div class="right-col">
        <div class="chart-card">
          <div class="chart-header">利润率趋势（%）</div>
          <div ref="profitTrendRef" style="height: 168px" />
        </div>
        <div class="chart-card">
          <div class="chart-header">经营预警 & 事项</div>
          <div class="alert-list">
            <div
              v-for="a in businessAlerts"
              :key="a.text"
              class="al-item"
              :class="a.level"
            >
              <el-icon size="15"><component :is="a.icon" /></el-icon>
              <div class="al-body">
                <div class="al-text">{{ a.text }}</div>
                <div class="al-time">{{ a.time }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gm-page { padding: 4px; display: flex; flex-direction: column; gap: 14px; background: #f8fafc; min-height: 100%; }

.gm-header { display: flex; justify-content: space-between; align-items: center; background: #fff; border-radius: 10px; padding: 14px 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.gm-header-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.gm-title { display: flex; align-items: center; gap: 10px; font-size: 18px; font-weight: 700; color: #0f172a; }
.gm-subtitle { font-size: 13px; color: #94a3b8; font-weight: 400; }
.gm-clock { font-size: 13px; color: #64748b; }

.kpi-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; }
.kpi-card { background: #fff; border-radius: 10px; padding: 14px 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); border-top: 3px solid #e2e8f0; }
.kpi-card:nth-child(1) { border-top-color: #0ea5e9; }
.kpi-card:nth-child(2) { border-top-color: #10b981; }
.kpi-card:nth-child(3) { border-top-color: #6366f1; }
.kpi-card:nth-child(4) { border-top-color: #f59e0b; }
.kpi-card:nth-child(5) { border-top-color: #14b8a6; }
.kpi-card:nth-child(6) { border-top-color: #a855f7; }
.kc-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.kc-label { font-size: 12px; color: #64748b; }
.kc-change { font-size: 11px; font-weight: 600; }
.kc-change.up { color: #10b981; }
.kc-change.down { color: #ef4444; }
.kc-val { font-size: 24px; font-weight: 700; line-height: 1.2; }
.kc-unit { font-size: 12px; font-weight: 400; margin-left: 2px; opacity: 0.7; }
.kc-sub { font-size: 11px; color: #94a3b8; margin-top: 4px; }
.kc-hint { font-size: 10px; color: #0ea5e9; margin-top: 6px; opacity: 0; transition: opacity 0.2s; }
.kpi-clickable { cursor: pointer; transition: box-shadow 0.2s, transform 0.15s; }
.kpi-clickable:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.14); transform: translateY(-2px); }
.kpi-clickable:hover .kc-hint { opacity: 1; }

.gm-main { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; }
.chart-col, .mid-col, .right-col { display: flex; flex-direction: column; gap: 14px; }
.chart-card { background: #fff; border-radius: 10px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); flex: 1; }
.chart-header { font-size: 14px; font-weight: 600; color: #0f172a; margin-bottom: 10px; }

.customer-list { display: flex; flex-direction: column; gap: 8px; }
.cl-item { display: flex; align-items: center; gap: 8px; }
.cl-rank { width: 20px; height: 20px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; color: #fff; flex-shrink: 0; background: #94a3b8; }
.cl-rank.rank-1 { background: #f59e0b; }
.cl-rank.rank-2 { background: #94a3b8; }
.cl-rank.rank-3 { background: #cd7c54; }
.cl-name { font-size: 12px; color: #303133; width: 80px; flex-shrink: 0; }
.cl-bar-bg { flex: 1; height: 8px; background: #f0f0f0; border-radius: 4px; overflow: hidden; }
.cl-bar-fill { height: 100%; background: linear-gradient(90deg, #0ea5e9, #38bdf8); border-radius: 4px; }
.cl-rev { font-size: 12px; font-weight: 600; color: #0ea5e9; width: 34px; text-align: right; }
.cl-share { font-size: 11px; width: 38px; text-align: right; font-weight: 500; }
.cl-share.up { color: #10b981; }
.cl-share.down { color: #ef4444; }

.alert-list { display: flex; flex-direction: column; gap: 8px; }
.al-item { display: flex; gap: 10px; padding: 8px 10px; border-radius: 8px; }
.al-item.success { background: #f0fdf4; color: #10b981; }
.al-item.warning { background: #fffbeb; color: #d97706; }
.al-item.info { background: #eff6ff; color: #0ea5e9; }
.al-body { flex: 1; }
.al-text { font-size: 12px; color: #303133; line-height: 1.4; }
.al-time { font-size: 11px; color: #94a3b8; margin-top: 2px; }
</style>

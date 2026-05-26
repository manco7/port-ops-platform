<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as echarts from 'echarts'
import { pickCfg } from '@/utils/configLookup'

const router = useRouter()
const activeTab = ref('annual')
const selectedYear = ref(2026)

// ── 业务类型配置 ──────────────────────────────────────
const BIZ_CFG = {
  CONTAINER: { label: '集装箱', color: '#0ea5e9', bg: '#dbeafe', unit: 'TEU',   unitLabel: '元/箱',    icon: '📦' },
  BULK:      { label: '散杂货', color: '#10b981', bg: '#dcfce7', unit: '吨',    unitLabel: '元/吨',    icon: '⛵' },
  TRANSIT:   { label: '中转库', color: '#f59e0b', bg: '#fef3c7', unit: '吨',    unitLabel: '元/吨·月', icon: '🏭' },
  WASTE:     { label: '废土外运', color: '#64748b', bg: '#f1f5f9', unit: '吨',  unitLabel: '元/吨',    icon: '🚚' },
}
type BizType = keyof typeof BIZ_CFG

function bizCfg(biz: BizType) {
  return BIZ_CFG[biz]
}

function bizCfgRow(biz: string) {
  return pickCfg(BIZ_CFG, biz) ?? BIZ_CFG.BULK
}

// ── 年度目标数据 ──────────────────────────────────────
interface AnnualTarget {
  bizType: BizType
  annualQty: number    // 年度目标量
  unitPrice: number    // 合同单价
  doneQty: number      // 已完成量（YTD）
  editing: boolean
}

const annualTargets = ref<AnnualTarget[]>([
  { bizType: 'CONTAINER', annualQty: 200000, unitPrice: 450,  doneQty: 68400,  editing: false },
  { bizType: 'BULK',      annualQty: 600000, unitPrice: 1050, doneQty: 251200, editing: false },
  { bizType: 'TRANSIT',   annualQty: 180000, unitPrice: 18,   doneQty: 68400,  editing: false },
  { bizType: 'WASTE',     annualQty: 480000, unitPrice: 85,   doneQty: 192000, editing: false },
])

function annualRevenue(t: AnnualTarget) {
  return Math.round(t.annualQty * t.unitPrice / 10000)
}
function doneRevenue(t: AnnualTarget) {
  return Math.round(t.doneQty * t.unitPrice / 10000)
}
function donePct(t: AnnualTarget) {
  return t.annualQty ? Math.round(t.doneQty / t.annualQty * 100) : 0
}

const totalAnnualRevenue = computed(() => annualTargets.value.reduce((s, t) => s + annualRevenue(t), 0))
const totalDoneRevenue   = computed(() => annualTargets.value.reduce((s, t) => s + doneRevenue(t), 0))
const overallPct = computed(() =>
  totalAnnualRevenue.value ? Math.round(totalDoneRevenue.value / totalAnnualRevenue.value * 100) : 0
)

function saveAnnualTargets() {
  annualTargets.value.forEach(t => t.editing = false)
  ElMessage.success('年度目标已保存，可前往月度管理进行拆解调整')
  // 联动拆解月度目标
  distributeToMonthly()
}

// ── 月度目标数据 ──────────────────────────────────────
// 旺季权重（1-12月，合计12，数值越高该月分配越多）
const seasonWeights = ref([0.7, 0.7, 0.9, 1.0, 1.1, 1.2, 1.2, 1.1, 1.0, 0.9, 0.8, 0.7])
const weightSum = computed(() => seasonWeights.value.reduce((a, b) => a + b, 0))

interface MonthlyTarget {
  month: number
  targetQty: number     // 各业务合计吨/TEU（散杂货为主）
  targetRevenue: number // 万元
  doneQty: number
  doneRevenue: number
  manualAdj: number     // 手动调整量（吨）
}

const monthlyTargets = ref<MonthlyTarget[]>([])

function distributeToMonthly() {
  // 以散杂货主货量+集装箱折算为主指标
  const bulkAnnual = annualTargets.value.find(t => t.bizType === 'BULK')?.annualQty ?? 600000
  const bulkPrice  = annualTargets.value.find(t => t.bizType === 'BULK')?.unitPrice ?? 1050
  const totalAnnualRev = totalAnnualRevenue.value // 万元

  monthlyTargets.value = Array.from({ length: 12 }, (_, i) => {
    const w     = seasonWeights.value[i]
    const share = w / weightSum.value
    const qty   = Math.round(bulkAnnual * share)
    const rev   = Math.round(totalAnnualRev * share)
    // 模拟已完成数据（只有1-5月有数据）
    const doneFactors = [0.98, 0.95, 1.02, 0.92, 0.41]
    const revFactors = [0.99, 0.94, 1.01, 0.93, 0.42]
    const done  = i < 5 ? Math.round(qty * doneFactors[i]) : 0
    return {
      month: i + 1,
      targetQty: qty,
      targetRevenue: rev,
      doneQty: done,
      doneRevenue: i < 5 ? Math.round(rev * revFactors[i]) : 0,
      manualAdj: 0,
    }
  })
}

function monthDonePct(m: MonthlyTarget) {
  return m.targetQty ? Math.min(100, Math.round(m.doneQty / m.targetQty * 100)) : 0
}
function monthProgColor(pct: number) {
  return pct >= 90 ? '#10b981' : pct >= 60 ? '#0ea5e9' : '#f59e0b'
}

function adjustMonth(m: MonthlyTarget, delta: number) {
  m.targetQty   = Math.max(0, m.targetQty + delta)
  m.targetRevenue = Math.round(m.targetQty * (annualTargets.value.find(t => t.bizType === 'BULK')?.unitPrice ?? 1050) / 10000)
  m.manualAdj += delta
}

// ── 月度图表 ──────────────────────────────────────────
const monthChartRef = ref<HTMLDivElement>()
let monthChart: echarts.ECharts | null = null

function redistribMonthly() {
  distributeToMonthly()
  setTimeout(initMonthChart, 100)
}

function initMonthChart() {
  if (!monthChartRef.value || !monthlyTargets.value.length) return
  monthChart?.dispose()
  monthChart = echarts.init(monthChartRef.value)
  const months = monthlyTargets.value.map(m => `${m.month}月`)
  monthChart.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { data: ['目标量（万吨）', '实际完成（万吨）', '目标收入（百万）'], top: 4, textStyle: { fontSize: 11 } },
    grid: { left: 48, right: 16, top: 44, bottom: 28 },
    xAxis: { type: 'category', data: months, axisLabel: { fontSize: 11 } },
    yAxis: [
      { type: 'value', name: '万吨', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
      { type: 'value', name: '百万元', axisLabel: { fontSize: 10 }, splitLine: { show: false } },
    ],
    series: [
      {
        name: '目标量（万吨）', type: 'bar', barMaxWidth: 20,
        data: monthlyTargets.value.map(m => +(m.targetQty / 10000).toFixed(1)),
        itemStyle: { color: '#bae6fd', borderRadius: [3,3,0,0] },
      },
      {
        name: '实际完成（万吨）', type: 'bar', barMaxWidth: 20,
        data: monthlyTargets.value.map(m => +(m.doneQty / 10000).toFixed(1)),
        itemStyle: { color: '#10b981', borderRadius: [3,3,0,0] },
      },
      {
        name: '目标收入（百万）', type: 'line', yAxisIndex: 1, smooth: true,
        data: monthlyTargets.value.map(m => +(m.targetRevenue / 100).toFixed(1)),
        lineStyle: { color: '#0ea5e9', width: 2 },
        itemStyle: { color: '#0ea5e9' },
        symbol: 'circle', symbolSize: 5,
      },
    ],
  })
}

// ── 日度日历数据 ──────────────────────────────────────
const calMonth = ref(5)  // 默认5月
const WORK_DAYS_PER_MONTH = 25

const currentMonthTarget = computed(() => monthlyTargets.value.find(m => m.month === calMonth.value))
const dailyTargetQty = computed(() =>
  currentMonthTarget.value ? Math.round(currentMonthTarget.value.targetQty / WORK_DAYS_PER_MONTH) : 0
)
const dailyTargetRev = computed(() =>
  currentMonthTarget.value ? Math.round(currentMonthTarget.value.targetRevenue / WORK_DAYS_PER_MONTH) : 0
)

// 生成日历网格（该月每一天）
const calDays = computed(() => {
  const year = selectedYear.value
  const month = calMonth.value
  const daysInMonth = new Date(year, month, 0).getDate()
  const firstDow = new Date(year, month - 1, 1).getDay() // 0=Sun

  // 补足前导空格（周日为首）
  const cells: { day: number | null; hasplan: boolean; done: number; isWeekend: boolean }[] = []
  for (let i = 0; i < firstDow; i++) cells.push({ day: null, hasplan: false, done: 0, isWeekend: false })

  for (let d = 1; d <= daysInMonth; d++) {
    const dow = new Date(year, month - 1, d).getDay()
    const isWeekend = dow === 0 || dow === 6
    // 模拟：1-25日有计划，周末无计划，5月26日之后无计划（今天）
    const hasplan = !isWeekend && !(month === 5 && d > 25)
    const done = hasplan && d < 26 ? Math.round(dailyTargetQty.value * (0.85 + Math.random() * 0.25)) : 0
    cells.push({ day: d, hasplan, done, isWeekend })
  }
  return cells
})

const monthAccumDone = computed(() => currentMonthTarget.value?.doneQty ?? 0)
const monthAccumTarget = computed(() => currentMonthTarget.value?.targetQty ?? 0)
const monthRemainDays = computed(() => {
  const daysInMonth = new Date(selectedYear.value, calMonth.value, 0).getDate()
  return daysInMonth - 25  // 今天5月26日
})

function goToDispatchPlan(day: number) {
  router.push(`/dispatch/plan?date=${selectedYear.value}-${String(calMonth.value).padStart(2,'0')}-${String(day).padStart(2,'0')}`)
}

// ── 生命周期 ──────────────────────────────────────────
onMounted(() => {
  distributeToMonthly()
  // 图表延迟初始化，等 tab 切换后触发
})

function onTabChange(tab: string) {
  if (tab === 'monthly') {
    setTimeout(initMonthChart, 100)
  }
}

onUnmounted(() => { monthChart?.dispose() })
</script>

<template>
  <div class="page">

    <!-- 顶部标题栏 -->
    <div class="top-bar">
      <div class="top-left">
        <span class="page-title">销售目标管理</span>
        <el-select v-model="selectedYear" size="small" style="width:90px;margin-left:14px">
          <el-option :value="2025" label="2025年" />
          <el-option :value="2026" label="2026年" />
          <el-option :value="2027" label="2027年" />
        </el-select>
      </div>
      <div class="top-right">
        <el-button size="small" plain @click="router.push('/sales/business-analysis')">经营分析 →</el-button>
        <el-button size="small" plain @click="router.push('/dispatch/plan')">调度计划 →</el-button>
        <el-button type="primary" size="small" @click="saveAnnualTargets">保存并拆解目标</el-button>
      </div>
    </div>

    <!-- 年度总览 KPI -->
    <div class="annual-kpi-row">
      <div class="ak-card ak-total">
        <div class="ak-label">{{ selectedYear }}年度目标总收入</div>
        <div class="ak-val">{{ totalAnnualRevenue.toLocaleString() }}<span class="ak-unit">万元</span></div>
        <div class="ak-sub">已完成 {{ totalDoneRevenue.toLocaleString() }}万元 · YTD完成率
          <b :style="{ color: overallPct >= 80 ? '#10b981' : overallPct >= 50 ? '#0ea5e9' : '#f59e0b' }">{{ overallPct }}%</b>
        </div>
        <el-progress :percentage="overallPct" :stroke-width="6" :color="overallPct >= 80 ? '#10b981' : '#0ea5e9'" :show-text="false" style="margin-top:8px" />
      </div>
      <div
        v-for="t in annualTargets" :key="t.bizType"
        class="ak-card"
        :style="{ borderTopColor: bizCfg(t.bizType).color }"
      >
        <div class="ak-biz-icon">{{ bizCfg(t.bizType).icon }}</div>
        <div class="ak-label">{{ bizCfg(t.bizType).label }}</div>
        <div class="ak-val" :style="{ color: bizCfg(t.bizType).color }">
          {{ (t.annualQty / 10000).toFixed(0) }}<span class="ak-unit">万{{ bizCfg(t.bizType).unit }}</span>
        </div>
        <div class="ak-sub">
          预计收入 {{ annualRevenue(t) }}万元
        </div>
        <el-progress
          :percentage="donePct(t)"
          :stroke-width="5"
          :color="bizCfg(t.bizType).color"
          :show-text="false"
          style="margin-top:6px"
        />
        <div class="ak-done-txt">
          已完成 {{ (t.doneQty/10000).toFixed(1) }}万 · <b :style="{color: bizCfg(t.bizType).color}">{{ donePct(t) }}%</b>
        </div>
      </div>
    </div>

    <!-- 主 Tab -->
    <el-tabs v-model="activeTab" type="border-card" class="main-tabs" @tab-change="onTabChange">

      <!-- ① 年度目标设定 -->
      <el-tab-pane label="年度目标设定" name="annual">
        <div class="tab-header">
          <span class="tab-section-title">{{ selectedYear }}年度销售目标配置</span>
          <div style="display:flex;gap:8px">
            <el-button size="small" plain @click="distributeToMonthly(); activeTab='monthly'">拆解到月度 →</el-button>
            <el-button type="primary" size="small" @click="saveAnnualTargets">保存目标</el-button>
          </div>
        </div>

        <el-table :data="annualTargets" stripe size="small" class="target-table">
          <!-- 货种 -->
          <el-table-column label="业务类型" width="130">
            <template #default="{ row }">
              <span class="biz-tag" :style="{ background: bizCfgRow(row.bizType).bg, color: bizCfgRow(row.bizType).color }">
                {{ bizCfgRow(row.bizType).icon }} {{ bizCfgRow(row.bizType).label }}
              </span>
            </template>
          </el-table-column>

          <!-- 年度目标量（可编辑） -->
          <el-table-column label="年度目标量" width="200">
            <template #default="{ row }">
              <div v-if="!row.editing" class="editable-cell" @click="row.editing=true">
                <span class="ec-val">{{ row.annualQty.toLocaleString() }}</span>
                <span class="ec-unit">{{ bizCfgRow(row.bizType).unit }}</span>
                <el-icon class="ec-edit-icon"><Edit /></el-icon>
              </div>
              <el-input-number
                v-else
                v-model="row.annualQty"
                :min="0" :step="10000"
                size="small"
                style="width:160px"
                @blur="row.editing=false"
              />
            </template>
          </el-table-column>

          <!-- 合同单价（可编辑） -->
          <el-table-column label="参考单价" width="170">
            <template #default="{ row }">
              <div v-if="!row.editing" class="editable-cell" @click="row.editing=true">
                <span class="ec-val">{{ row.unitPrice }}</span>
                <span class="ec-unit">{{ bizCfgRow(row.bizType).unitLabel }}</span>
                <el-icon class="ec-edit-icon"><Edit /></el-icon>
              </div>
              <el-input-number
                v-else
                v-model="row.unitPrice"
                :min="0" :step="10"
                size="small"
                style="width:140px"
                @blur="row.editing=false"
              />
            </template>
          </el-table-column>

          <!-- 预计年收入 -->
          <el-table-column label="预计年收入" width="140">
            <template #default="{ row }">
              <span style="font-weight:600;color:#0ea5e9">{{ annualRevenue(row).toLocaleString() }} 万元</span>
            </template>
          </el-table-column>

          <!-- YTD 已完成 -->
          <el-table-column label="YTD已完成" width="150">
            <template #default="{ row }">
              <div>
                <div style="font-size:12px;color:#10b981;font-weight:600">{{ (row.doneQty/10000).toFixed(1) }}万{{ bizCfgRow(row.bizType).unit }}</div>
                <div style="font-size:11px;color:#94a3b8">收入 {{ doneRevenue(row) }}万元</div>
              </div>
            </template>
          </el-table-column>

          <!-- YTD 完成率 -->
          <el-table-column label="YTD完成率" min-width="160">
            <template #default="{ row }">
              <div>
                <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">
                  <span>{{ donePct(row) }}%</span>
                  <span style="color:#94a3b8">目标 {{ row.annualQty.toLocaleString() }}</span>
                </div>
                <el-progress
                  :percentage="donePct(row)"
                  :color="donePct(row)>=80?'#10b981':donePct(row)>=50?'#0ea5e9':'#f59e0b'"
                  :stroke-width="7"
                  :show-text="false"
                />
              </div>
            </template>
          </el-table-column>

          <!-- 月均目标 -->
          <el-table-column label="月均目标" width="130">
            <template #default="{ row }">
              <span style="color:#6366f1;font-size:13px">
                {{ Math.round(row.annualQty/12).toLocaleString() }} {{ bizCfgRow(row.bizType).unit }}/月
              </span>
            </template>
          </el-table-column>

          <!-- 日均目标 -->
          <el-table-column label="日均目标" width="130">
            <template #default="{ row }">
              <span style="color:#f59e0b;font-size:13px">
                {{ Math.round(row.annualQty/12/WORK_DAYS_PER_MONTH).toLocaleString() }} {{ bizCfgRow(row.bizType).unit }}/天
              </span>
            </template>
          </el-table-column>
        </el-table>

        <!-- 汇总行 -->
        <div class="annual-summary">
          <span>年度总目标收入：<b style="color:#0ea5e9;font-size:16px">{{ totalAnnualRevenue.toLocaleString() }} 万元</b></span>
          <span>YTD已完成：<b style="color:#10b981">{{ totalDoneRevenue.toLocaleString() }} 万元</b></span>
          <span>综合完成率：<b style="color:#6366f1;font-size:15px">{{ overallPct }}%</b></span>
          <el-button size="small" type="success" style="margin-left:auto" @click="distributeToMonthly(); activeTab='monthly'; ElMessage.success('已拆解到月度目标')">
            拆解到月度 →
          </el-button>
        </div>

        <!-- 逻辑说明 -->
        <div class="logic-tip">
          <el-icon><InfoFilled /></el-icon>
          年度目标保存后，系统将按旺季权重自动拆解至12个月。月度目标可在"月度目标管理"中手动微调；
          日度目标 = 月度目标 ÷ {{ WORK_DAYS_PER_MONTH }} 个工作日，将作为调度计划的生产基准。
        </div>
      </el-tab-pane>

      <!-- ② 月度目标管理 -->
      <el-tab-pane label="月度目标管理" name="monthly">
        <div class="tab-header">
          <span class="tab-section-title">{{ selectedYear }}年月度目标拆解</span>
          <div style="display:flex;align-items:center;gap:12px">
            <span class="weight-tip">旺季权重已配置 · 合计：{{ weightSum.toFixed(1) }}</span>
            <el-button size="small" plain @click="redistribMonthly">重新按权重拆解</el-button>
            <el-button type="primary" size="small" @click="ElMessage.success('月度目标已保存')">保存月度目标</el-button>
          </div>
        </div>

        <div class="monthly-layout">
          <!-- 左侧：月度表格 -->
          <div class="monthly-table-wrap">
            <el-table :data="monthlyTargets" stripe size="small" height="420">
              <el-table-column label="月份" width="60">
                <template #default="{ row }">
                  <span :style="{ fontWeight: row.month===5?'700':'400', color: row.month===5?'#0ea5e9':'' }">
                    {{ row.month }}月
                  </span>
                </template>
              </el-table-column>
              <el-table-column label="旺季权重" width="80">
                <template #default="{ row }">
                  <span :style="{ color: seasonWeights[row.month-1]>1 ? '#f59e0b' : '#64748b' }">
                    ×{{ seasonWeights[row.month-1].toFixed(1) }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column label="目标量（万吨）" width="130">
                <template #default="{ row }">
                  <div style="display:flex;align-items:center;gap:4px">
                    <el-button size="small" text @click="adjustMonth(row,-1000)" style="padding:0 2px">－</el-button>
                    <span style="font-weight:600;color:#0ea5e9;min-width:50px;text-align:center">
                      {{ (row.targetQty/10000).toFixed(1) }}
                    </span>
                    <el-button size="small" text @click="adjustMonth(row,1000)" style="padding:0 2px">＋</el-button>
                  </div>
                </template>
              </el-table-column>
              <el-table-column label="目标收入（万）" width="110">
                <template #default="{ row }">{{ row.targetRevenue.toLocaleString() }}</template>
              </el-table-column>
              <el-table-column label="实际完成（万吨）" width="130">
                <template #default="{ row }">
                  <span :style="{ color: row.doneQty > 0 ? '#10b981' : '#94a3b8' }">
                    {{ row.doneQty > 0 ? (row.doneQty/10000).toFixed(1) : '——' }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column label="完成率" min-width="130">
                <template #default="{ row }">
                  <div v-if="row.doneQty > 0">
                    <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px">
                      <span :style="{ color: monthProgColor(monthDonePct(row)), fontWeight:'600' }">{{ monthDonePct(row) }}%</span>
                      <span style="color:#94a3b8">日均 {{ Math.round(row.targetQty/WORK_DAYS_PER_MONTH/10000*10)/10 }}万吨</span>
                    </div>
                    <el-progress
                      :percentage="monthDonePct(row)"
                      :color="monthProgColor(monthDonePct(row))"
                      :stroke-width="5"
                      :show-text="false"
                    />
                  </div>
                  <span v-else style="font-size:11px;color:#94a3b8">未开始</span>
                </template>
              </el-table-column>
              <el-table-column label="调度计划" width="80">
                <template #default="{ row }">
                  <el-button
                    size="small" text type="primary"
                    @click="calMonth=row.month; activeTab='daily'"
                  >日历 →</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>

          <!-- 右侧：图表 -->
          <div class="monthly-chart-wrap">
            <div class="chart-title">目标 vs 实际完成（月度对比）</div>
            <div ref="monthChartRef" style="height:380px" />
          </div>
        </div>

        <!-- 月度汇总 -->
        <div class="monthly-summary">
          <span>全年目标总量：<b style="color:#0ea5e9">{{ (monthlyTargets.reduce((s,m)=>s+m.targetQty,0)/10000).toFixed(1) }}万吨</b></span>
          <span>全年目标收入：<b style="color:#6366f1">{{ monthlyTargets.reduce((s,m)=>s+m.targetRevenue,0).toLocaleString() }}万元</b></span>
          <span>YTD实际完成：<b style="color:#10b981">{{ (monthlyTargets.reduce((s,m)=>s+m.doneQty,0)/10000).toFixed(1) }}万吨</b></span>
        </div>
      </el-tab-pane>

      <!-- ③ 日度目标（日历视图） -->
      <el-tab-pane label="日度计划日历" name="daily">
        <div class="tab-header">
          <div style="display:flex;align-items:center;gap:12px">
            <span class="tab-section-title">日度目标日历</span>
            <el-select v-model="calMonth" size="small" style="width:90px">
              <el-option v-for="m in 12" :key="m" :value="m" :label="`${m}月`" />
            </el-select>
          </div>
          <div style="display:flex;align-items:center;gap:12px">
            <span class="daily-target-badge">
              今日基准：<b>{{ dailyTargetQty.toLocaleString() }} 吨</b> · <b>{{ dailyTargetRev.toLocaleString() }}万元</b>
            </span>
            <el-button size="small" plain @click="router.push('/dispatch/plan')">查看调度计划 →</el-button>
          </div>
        </div>

        <!-- 月度小结 -->
        <div class="daily-month-kpis">
          <div class="dmk-item">
            <div class="dmk-val" style="color:#0ea5e9">{{ (monthAccumTarget/10000).toFixed(1) }}<span class="dmk-unit">万吨</span></div>
            <div class="dmk-lbl">{{ calMonth }}月目标</div>
          </div>
          <div class="dmk-item">
            <div class="dmk-val" style="color:#10b981">{{ (monthAccumDone/10000).toFixed(1) }}<span class="dmk-unit">万吨</span></div>
            <div class="dmk-lbl">本月已完成</div>
          </div>
          <div class="dmk-item">
            <div class="dmk-val" style="color:#f59e0b">{{ dailyTargetQty.toLocaleString() }}<span class="dmk-unit">吨/天</span></div>
            <div class="dmk-lbl">日均目标</div>
          </div>
          <div class="dmk-item">
            <div class="dmk-val" style="color:#6366f1">{{ monthRemainDays }}<span class="dmk-unit">天</span></div>
            <div class="dmk-lbl">本月剩余天数</div>
          </div>
          <div class="dmk-item" style="flex:1">
            <div class="dmk-val">
              {{ monthAccumTarget > 0 ? Math.round(monthAccumDone/monthAccumTarget*100) : 0 }}%
            </div>
            <div class="dmk-lbl">本月完成率</div>
            <el-progress
              :percentage="monthAccumTarget > 0 ? Math.min(100,Math.round(monthAccumDone/monthAccumTarget*100)) : 0"
              :stroke-width="7" color="#0ea5e9" :show-text="false" style="margin-top:4px"
            />
          </div>
        </div>

        <!-- 日历网格 -->
        <div class="cal-wrap">
          <!-- 周头 -->
          <div class="cal-week-header">
            <div v-for="d in ['日','一','二','三','四','五','六']" :key="d" class="cwh-cell">{{ d }}</div>
          </div>
          <!-- 日期格 -->
          <div class="cal-grid">
            <div
              v-for="(cell, idx) in calDays"
              :key="idx"
              class="cal-cell"
              :class="{
                'cal-empty': !cell.day,
                'cal-weekend': cell.isWeekend,
                'cal-has-plan': cell.hasplan,
                'cal-today': cell.day === 26 && calMonth === 5,
                'cal-future': cell.day !== null && !cell.hasplan && !cell.isWeekend,
              }"
              @click="cell.day && !cell.isWeekend && goToDispatchPlan(cell.day)"
            >
              <template v-if="cell.day">
                <div class="cc-day">{{ cell.day }}</div>
                <div v-if="!cell.isWeekend" class="cc-target">目标 {{ (dailyTargetQty/10000).toFixed(1) }}万</div>
                <div v-if="cell.done > 0" class="cc-done">完成 {{ (cell.done/10000).toFixed(1) }}万</div>
                <div v-if="cell.isWeekend" class="cc-rest">休</div>
                <div v-if="cell.hasplan" class="cc-plan-dot" />
              </template>
            </div>
          </div>
        </div>

        <!-- 图例 -->
        <div class="cal-legend">
          <span><span class="legend-dot has-plan" />有调度计划</span>
          <span><span class="legend-dot today" />今天</span>
          <span><span class="legend-dot weekend" />休息日</span>
          <span><span class="legend-dot future" />未排计划</span>
        </div>
      </el-tab-pane>

    </el-tabs>
  </div>
</template>

<script lang="ts">
// 需要在 setup 里访问 ElMessage，补充导出
export const WORK_DAYS_PER_MONTH = 25
</script>

<style scoped>
.page { padding: 2px; }

/* 顶栏 */
.top-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.top-left, .top-right { display: flex; align-items: center; gap: 8px; }
.page-title { font-size: 17px; font-weight: 700; color: #1e293b; }

/* 年度 KPI 卡片行 */
.annual-kpi-row { display: flex; gap: 10px; margin-bottom: 14px; }
.ak-card {
  background: #fff; border-radius: 8px; padding: 14px 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08); flex: 1;
  border-top: 3px solid #e2e8f0;
}
.ak-card.ak-total { border-top-color: #0ea5e9; min-width: 220px; }
.ak-biz-icon { font-size: 20px; margin-bottom: 4px; }
.ak-label { font-size: 12px; color: #64748b; margin-bottom: 4px; }
.ak-val { font-size: 22px; font-weight: 700; color: #1e293b; line-height: 1; }
.ak-unit { font-size: 12px; font-weight: 400; margin-left: 2px; color: #94a3b8; }
.ak-sub { font-size: 11px; color: #64748b; margin-top: 4px; }
.ak-done-txt { font-size: 11px; color: #64748b; margin-top: 4px; }

/* Tab 通用 */
.main-tabs { border-radius: 8px; }
.tab-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
.tab-section-title { font-size: 15px; font-weight: 700; color: #1e293b; }

/* 可编辑单元格 */
.editable-cell { display: flex; align-items: center; gap: 6px; cursor: pointer; padding: 2px 4px; border-radius: 4px; transition: background 0.15s; }
.editable-cell:hover { background: #f0f9ff; }
.ec-val { font-size: 14px; font-weight: 600; color: #1e293b; }
.ec-unit { font-size: 11px; color: #94a3b8; }
.ec-edit-icon { font-size: 12px; color: #0ea5e9; opacity: 0; transition: opacity 0.15s; }
.editable-cell:hover .ec-edit-icon { opacity: 1; }

/* 业务标签 */
.biz-tag { padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 700; }

/* 年度汇总 */
.annual-summary {
  display: flex; align-items: center; gap: 24px; margin-top: 12px; padding: 12px 16px;
  background: #f0f9ff; border-radius: 8px; font-size: 13px; color: #475569;
}
.annual-summary b { font-size: 15px; }
.logic-tip {
  display: flex; align-items: flex-start; gap: 8px; margin-top: 10px; padding: 10px 14px;
  background: #fffbeb; border-left: 3px solid #f59e0b; border-radius: 4px;
  font-size: 12px; color: #92400e;
}

/* 月度布局 */
.monthly-layout { display: flex; gap: 16px; }
.monthly-table-wrap { flex: 1.2; overflow: auto; }
.monthly-chart-wrap { flex: 1; background: #fff; border-radius: 8px; padding: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
.chart-title { font-size: 13px; font-weight: 600; color: #475569; margin-bottom: 8px; }
.weight-tip { font-size: 12px; color: #64748b; }
.monthly-summary {
  display: flex; gap: 24px; margin-top: 12px; padding: 10px 14px;
  background: #f8fafc; border-radius: 6px; font-size: 13px; color: #475569;
}

/* 日度 KPI */
.daily-month-kpis {
  display: flex; gap: 10px; margin-bottom: 14px;
  background: #fff; border-radius: 8px; padding: 12px 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}
.dmk-item { flex: 1; text-align: center; padding: 0 8px; }
.dmk-val { font-size: 22px; font-weight: 700; color: #1e293b; }
.dmk-unit { font-size: 11px; font-weight: 400; margin-left: 2px; color: #94a3b8; }
.dmk-lbl { font-size: 11px; color: #64748b; margin-top: 3px; }
.daily-target-badge {
  background: #f0f9ff; border: 1px solid #bae6fd; color: #0369a1;
  padding: 4px 12px; border-radius: 20px; font-size: 12px;
}

/* 日历 */
.cal-wrap { background: #fff; border-radius: 8px; padding: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.cal-week-header { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; margin-bottom: 4px; }
.cwh-cell { text-align: center; font-size: 12px; color: #94a3b8; font-weight: 600; padding: 4px 0; }
.cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
.cal-cell {
  min-height: 80px; border-radius: 6px; padding: 6px 8px;
  border: 1px solid #f1f5f9; position: relative; cursor: pointer;
  transition: all 0.15s;
}
.cal-cell:hover:not(.cal-empty):not(.cal-weekend) { border-color: #0ea5e9; box-shadow: 0 0 0 2px rgba(14,165,233,0.15); }
.cal-empty { background: transparent; border-color: transparent; cursor: default; }
.cal-weekend { background: #f8fafc; cursor: default; }
.cal-has-plan { background: #f0f9ff; border-color: #bae6fd; }
.cal-today { background: #e0f2fe !important; border-color: #0ea5e9 !important; border-width: 2px !important; }
.cal-future { background: #fafafa; }
.cc-day { font-size: 14px; font-weight: 700; color: #1e293b; margin-bottom: 4px; }
.cal-today .cc-day { color: #0369a1; }
.cal-weekend .cc-day { color: #94a3b8; }
.cc-target { font-size: 10px; color: #64748b; }
.cc-done { font-size: 10px; color: #10b981; font-weight: 600; }
.cc-rest { font-size: 10px; color: #c0c4cc; margin-top: 4px; }
.cc-plan-dot { width: 6px; height: 6px; border-radius: 50%; background: #0ea5e9; position: absolute; bottom: 6px; right: 8px; }

/* 图例 */
.cal-legend { display: flex; gap: 16px; margin-top: 10px; font-size: 12px; color: #64748b; }
.legend-dot { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 4px; }
.legend-dot.has-plan  { background: #bae6fd; border: 1px solid #0ea5e9; }
.legend-dot.today     { background: #e0f2fe; border: 2px solid #0ea5e9; }
.legend-dot.weekend   { background: #f8fafc; border: 1px solid #e2e8f0; }
.legend-dot.future    { background: #fafafa; border: 1px solid #f1f5f9; }

/* 目标表 */
.target-table { width: 100%; }
</style>

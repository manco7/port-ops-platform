<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import CargoBizLinks from '@/components/CargoBizLinks.vue'

const activeTab = ref('overview')
const yardMapRef = ref<HTMLDivElement>()
let yardChart: echarts.ECharts | null = null

const kpis = ref([
  { label: '在港箱量', value: 2847, unit: 'TEU', color: '#0ea5e9' },
  { label: '今日进箱', value: 136, unit: 'TEU', color: '#10b981' },
  { label: '今日出箱', value: 118, unit: 'TEU', color: '#f59e0b' },
  { label: '冷藏箱', value: 42, unit: 'TEU', color: '#6366f1' },
  { label: '堆场占用率', value: 68, unit: '%', color: '#ef4444' },
  { label: '今日作业船', value: 3, unit: '艘', color: '#14b8a6' },
])

const bookings = ref([
  { id: 'CBK001', customer: '华贸进出口', vessel: '振远3301', voyage: 'ZY2301', containerType: '20GP', qty: 40, loadStatus: '作业中', cargoDesc: '家电', etd: '2024-05-20 14:00', progress: 65 },
  { id: 'CBK002', customer: '南华货运', vessel: '港福601', voyage: 'GF2302', containerType: '40HQ', qty: 20, loadStatus: '待开始', cargoDesc: '机械零件', etd: '2024-05-21 08:00', progress: 0 },
  { id: 'CBK003', customer: '海丰贸易', vessel: '振远3301', voyage: 'ZY2301', containerType: '40GP', qty: 15, loadStatus: '已完成', cargoDesc: '轻工产品', etd: '2024-05-20 14:00', progress: 100 },
  { id: 'CBK004', customer: '东方集运', vessel: '丽星088', voyage: 'LS2305', containerType: '20GP', qty: 60, loadStatus: '待确认', cargoDesc: '农产品', etd: '2024-05-22 10:00', progress: 0 },
])

const containers = ref([
  { id: 'TGHU123456-7', type: '20GP', status: '在场', location: 'A01-03-2', customer: '华贸进出口', inDate: '2024-05-18', daysStayed: 2, isReefer: false, reeferTemp: null },
  { id: 'MSCU789012-3', type: '40HQ', status: '在场', location: 'B02-05-1', customer: '南华货运', inDate: '2024-05-17', daysStayed: 3, isReefer: false, reeferTemp: null },
  { id: 'CSAV345678-9', type: '40RF', status: '在场', location: 'R01-01-3', customer: '海丰贸易', inDate: '2024-05-19', daysStayed: 1, isReefer: true, reeferTemp: -18 },
  { id: 'OOLU901234-5', type: '20GP', status: '待提', location: 'A03-07-4', customer: '东方集运', inDate: '2024-05-16', daysStayed: 4, isReefer: false, reeferTemp: null },
  { id: 'APLU567890-1', type: '40RF', status: '在场', location: 'R01-02-2', customer: '冷链物流', inDate: '2024-05-18', daysStayed: 2, isReefer: true, reeferTemp: 4 },
])

const reeferAlerts = ref([
  { boxNo: 'CSAV345678-9', setTemp: -18, actualTemp: -17.2, status: 'NORMAL', lastCheck: '10分钟前' },
  { boxNo: 'APLU567890-1', setTemp: 4, actualTemp: 6.1, status: 'WARN', lastCheck: '5分钟前' },
  { boxNo: 'EGHU234567-8', setTemp: -20, actualTemp: -15.3, status: 'ALARM', lastCheck: '2分钟前' },
])

function initYardChart() {
  if (!yardMapRef.value) return
  yardChart = echarts.init(yardMapRef.value)
  const zones = ['A区', 'B区', 'C区', 'D区', 'E区', '冷藏区']
  const capacity = [500, 480, 400, 360, 300, 80]
  const occupied = [380, 320, 280, 200, 120, 42]
  yardChart.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { data: ['已用', '剩余'], top: 4 },
    grid: { left: 56, right: 16, top: 36, bottom: 36 },
    xAxis: { type: 'category', data: zones, axisLabel: { fontSize: 12 } },
    yAxis: { type: 'value', name: 'TEU', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
    series: [
      { name: '已用', type: 'bar', stack: 'capacity', data: occupied, itemStyle: { color: '#0ea5e9', borderRadius: [0, 0, 0, 0] }, barMaxWidth: 36 },
      { name: '剩余', type: 'bar', stack: 'capacity', data: capacity.map((c, i) => c - occupied[i]), itemStyle: { color: '#e2e8f0', borderRadius: [4, 4, 0, 0] }, barMaxWidth: 36 },
    ],
  })
}

onMounted(() => { initYardChart(); window.addEventListener('resize', () => yardChart?.resize()) })
onUnmounted(() => yardChart?.dispose())
</script>

<template>
  <div class="page">
    <CargoBizLinks biz-type="CONTAINER" title="集装箱业务" />
    <div class="kpi-row">
      <div v-for="k in kpis" :key="k.label" class="kpi-card">
        <div class="kpi-val" :style="{ color: k.color }">{{ k.value }}<span class="kpi-unit">{{ k.unit }}</span></div>
        <div class="kpi-lbl">{{ k.label }}</div>
      </div>
    </div>

    <div class="content-card">
      <el-tabs v-model="activeTab">
        <el-tab-pane label="订舱管理" name="overview">
          <el-table :data="bookings" stripe>
            <el-table-column prop="id" label="订舱单号" width="110" />
            <el-table-column prop="customer" label="客户" width="110" />
            <el-table-column prop="vessel" label="船名航次" width="130">
              <template #default="{ row }">{{ row.vessel }} / {{ row.voyage }}</template>
            </el-table-column>
            <el-table-column prop="containerType" label="箱型" width="70" />
            <el-table-column prop="qty" label="数量(TEU)" width="90" />
            <el-table-column prop="cargoDesc" label="货物描述" width="100" />
            <el-table-column prop="etd" label="计划开船" width="140" />
            <el-table-column label="进度" width="160">
              <template #default="{ row }">
                <el-progress :percentage="row.progress" :color="row.progress === 100 ? '#10b981' : '#0ea5e9'" :stroke-width="8" />
              </template>
            </el-table-column>
            <el-table-column label="状态" width="80">
              <template #default="{ row }">
                <el-tag
                  :type="row.loadStatus === '已完成' ? 'success' : row.loadStatus === '作业中' ? 'primary' : row.loadStatus === '待开始' ? 'warning' : 'info'"
                  size="small"
                >{{ row.loadStatus }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="100">
              <template #default>
                <el-button link type="primary" size="small">查看</el-button>
                <el-button link type="success" size="small">跟踪</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="集装箱台账" name="containers">
          <el-table :data="containers" stripe>
            <el-table-column prop="id" label="箱号" width="145" />
            <el-table-column prop="type" label="箱型" width="70" />
            <el-table-column prop="location" label="堆位" width="100" />
            <el-table-column prop="customer" label="货主" width="110" />
            <el-table-column prop="inDate" label="入场日期" width="110" />
            <el-table-column prop="daysStayed" label="在场天数" width="90" />
            <el-table-column label="冷藏" width="80">
              <template #default="{ row }">
                <el-tag v-if="row.isReefer" type="primary" size="small">{{ row.reeferTemp }}°C</el-tag>
                <span v-else style="color:#c0c4cc">否</span>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="80">
              <template #default="{ row }">
                <el-tag :type="row.status === '在场' ? 'success' : 'warning'" size="small">{{ row.status }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="堆场占用" name="yard">
          <div class="yard-layout">
            <div ref="yardMapRef" style="height: 240px; flex: 1" />
            <div class="reefer-panel">
              <div class="reefer-title">冷藏箱监控</div>
              <div v-for="r in reeferAlerts" :key="r.boxNo" class="reefer-item" :class="r.status.toLowerCase()">
                <div class="ri-box">{{ r.boxNo }}</div>
                <div class="ri-temp">
                  <span class="ri-set">设 {{ r.setTemp }}°C</span>
                  <span class="ri-actual" :style="{ color: r.status === 'ALARM' ? '#ef4444' : r.status === 'WARN' ? '#f59e0b' : '#10b981' }">
                    实 {{ r.actualTemp }}°C
                  </span>
                </div>
                <el-tag
                  :type="r.status === 'ALARM' ? 'danger' : r.status === 'WARN' ? 'warning' : 'success'"
                  size="small"
                >{{ r.status === 'ALARM' ? '报警' : r.status === 'WARN' ? '偏差' : '正常' }}</el-tag>
              </div>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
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
.content-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.yard-layout { display: flex; gap: 16px; }
.reefer-panel { width: 280px; }
.reefer-title { font-size: 14px; font-weight: 600; color: #303133; margin-bottom: 10px; }
.reefer-item { padding: 10px; border-radius: 6px; margin-bottom: 7px; border: 1.5px solid #ebeef5; }
.reefer-item.alarm { border-color: #fca5a5; background: #fff1f1; }
.reefer-item.warn { border-color: #fcd34d; background: #fffbeb; }
.ri-box { font-size: 12px; font-weight: 600; color: #303133; margin-bottom: 4px; }
.ri-temp { display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 12px; }
.ri-set { color: #909399; }
.ri-actual { font-weight: 600; }
</style>

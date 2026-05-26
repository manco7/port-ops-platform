<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import { ElMessage } from 'element-plus'
import CargoBizLinks from '@/components/CargoBizLinks.vue'

const activeTab = ref('orders')
const trendRef = ref<HTMLDivElement>()
let trendChart: echarts.ECharts | null = null

const kpis = ref([
  { label: '本月外运量', value: '28,640', unit: '吨', color: '#0ea5e9' },
  { label: '今日外运', value: '1,280', unit: '吨', color: '#10b981' },
  { label: '在途车辆', value: 18, unit: '辆', color: '#6366f1' },
  { label: '待外运堆量', value: '12,400', unit: '吨', color: '#f59e0b' },
  { label: '合规处置率', value: '100', unit: '%', color: '#14b8a6' },
  { label: '本月运单', value: 142, unit: '单', color: '#ef4444' },
])

const orders = ref([
  { id: 'WS001', projectName: '港区疏浚项目', soilType: '淤泥', totalTon: 8000, dispatchedTon: 4800, disposalSite: '东郊环保填埋场', transportCo: '绿运物流', startDate: '2024-05-01', planEndDate: '2024-05-30', status: '运输中', compliance: true },
  { id: 'WS002', projectName: '港池扩建开挖', soilType: '建筑土', totalTon: 15000, dispatchedTon: 15000, disposalSite: '南区综合利用场', transportCo: '博达运输', startDate: '2024-04-15', planEndDate: '2024-05-15', status: '已完成', compliance: true },
  { id: 'WS003', projectName: '码头改造泥土', soilType: '淤泥质土', totalTon: 3200, dispatchedTon: 0, disposalSite: '待确认', transportCo: '---', startDate: '---', planEndDate: '2024-06-01', status: '待开始', compliance: true },
  { id: 'WS004', projectName: '临港道路施工渣土', soilType: '建筑渣土', totalTon: 5600, dispatchedTon: 2200, disposalSite: '市政渣土场', transportCo: '绿运物流', startDate: '2024-05-10', planEndDate: '2024-06-10', status: '运输中', compliance: true },
])

const vehicles = ref([
  { id: 'WV001', plate: '粤B X1234', driver: '张铁柱', phone: '138****1234', loadTon: 35, orderId: 'WS001', status: '运输中', route: '港区→东郊填埋场', location: '市区干道', onlineTime: '07:30', estimatedReturn: '10:40' },
  { id: 'WV002', plate: '粤B Y5678', driver: '李大勇', phone: '139****5678', loadTon: 38, orderId: 'WS001', status: '卸土中', route: '港区→东郊填埋场', location: '东郊填埋场', onlineTime: '07:45', estimatedReturn: '10:15' },
  { id: 'WV003', plate: '粤B Z9012', driver: '王建国', phone: '135****9012', loadTon: 32, orderId: 'WS004', status: '返回中', route: '港区→市政渣土场', location: '返程途中', onlineTime: '06:30', estimatedReturn: '09:30' },
  { id: 'WV004', plate: '粤B W3456', driver: '赵志远', phone: '136****3456', loadTon: 40, orderId: 'WS004', status: '装土中', route: '港区→市政渣土场', location: '港区装土点', onlineTime: '09:00', estimatedReturn: '12:30' },
])

const disposalRecords = ref([
  { id: 'DR001', orderId: 'WS001', plate: '粤B X1234', loadTon: 35, site: '东郊环保填埋场', disposalTime: '2024-05-20 09:15', certNo: 'ECC20240520001', verifyStatus: '已核验' },
  { id: 'DR002', orderId: 'WS002', plate: '粤B A1111', loadTon: 40, site: '南区综合利用场', disposalTime: '2024-05-20 08:50', certNo: 'ECC20240520002', verifyStatus: '已核验' },
  { id: 'DR003', orderId: 'WS001', plate: '粤B Y5678', loadTon: 38, site: '东郊环保填埋场', disposalTime: '2024-05-20 09:40', certNo: 'ECC20240520003', verifyStatus: '待核验' },
])

function initTrendChart() {
  if (!trendRef.value) return
  trendChart = echarts.init(trendRef.value)
  trendChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['日外运量(吨)', '车辆趟次'], top: 4 },
    grid: { left: 56, right: 16, top: 44, bottom: 36 },
    xAxis: { type: 'category', data: ['5/14', '5/15', '5/16', '5/17', '5/18', '5/19', '5/20'], axisLabel: { fontSize: 11 } },
    yAxis: [
      { type: 'value', name: '吨', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { type: 'dashed' } } },
      { type: 'value', name: '趟次', axisLabel: { fontSize: 11 } },
    ],
    series: [
      { name: '日外运量(吨)', type: 'bar', data: [1080, 1240, 960, 1380, 1260, 1320, 1280], barMaxWidth: 30, itemStyle: { color: '#0ea5e9', borderRadius: [4, 4, 0, 0] } },
      { name: '车辆趟次', type: 'line', yAxisIndex: 1, data: [30, 34, 28, 38, 35, 37, 36], smooth: true, lineStyle: { color: '#10b981' }, itemStyle: { color: '#10b981' } },
    ],
  })
}

function handleDispatch(row: typeof orders.value[0]) {
  ElMessage.success(`已为「${row.projectName}」调度4辆运土车`)
}

onMounted(() => { initTrendChart(); window.addEventListener('resize', () => trendChart?.resize()) })
onUnmounted(() => trendChart?.dispose())
</script>

<template>
  <div class="page">
    <CargoBizLinks biz-type="WASTE" title="废土外运" />
    <div class="kpi-row">
      <div v-for="k in kpis" :key="k.label" class="kpi-card">
        <div class="kpi-val" :style="{ color: k.color }">{{ k.value }}<span class="kpi-unit">{{ k.unit }}</span></div>
        <div class="kpi-lbl">{{ k.label }}</div>
      </div>
    </div>

    <div class="main-layout">
      <div class="content-card flex-1">
        <el-tabs v-model="activeTab">
          <el-tab-pane label="外运工单" name="orders">
            <el-table :data="orders" stripe>
              <el-table-column prop="id" label="工单号" width="85" />
              <el-table-column prop="projectName" label="项目名称" width="150" />
              <el-table-column prop="soilType" label="土质类型" width="100" />
              <el-table-column label="外运进度" width="160">
                <template #default="{ row }">
                  <el-progress
                    :percentage="Math.round((row.dispatchedTon / row.totalTon) * 100)"
                    :color="row.status === '已完成' ? '#10b981' : '#0ea5e9'"
                    :stroke-width="7"
                  />
                  <div style="font-size:10px;color:#606266">{{ row.dispatchedTon.toLocaleString() }}/{{ row.totalTon.toLocaleString() }}吨</div>
                </template>
              </el-table-column>
              <el-table-column prop="disposalSite" label="消纳场所" width="130" />
              <el-table-column prop="transportCo" label="承运商" width="90" />
              <el-table-column label="合规" width="65">
                <template #default>
                  <el-icon color="#10b981"><CircleCheck /></el-icon>
                </template>
              </el-table-column>
              <el-table-column label="状态" width="80">
                <template #default="{ row }">
                  <el-tag :type="row.status === '已完成' ? 'success' : row.status === '运输中' ? 'primary' : 'info'" size="small">{{ row.status }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="110">
                <template #default="{ row }">
                  <el-button link type="primary" size="small">详情</el-button>
                  <el-button v-if="row.status !== '已完成'" link type="success" size="small" @click="handleDispatch(row)">调车</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>

          <el-tab-pane label="在途车辆" name="vehicles">
            <div class="vehicle-grid">
              <div v-for="v in vehicles" :key="v.id" class="vc-card" :class="v.status === '卸土中' ? 'unloading' : v.status === '运输中' ? 'driving' : 'returning'">
                <div class="vc-top">
                  <span class="vc-plate">{{ v.plate }}</span>
                  <el-tag :type="v.status === '卸土中' ? 'warning' : v.status === '运输中' ? 'primary' : 'success'" size="small">{{ v.status }}</el-tag>
                </div>
                <div class="vc-driver">{{ v.driver }} · {{ v.loadTon }}吨</div>
                <div class="vc-route">{{ v.route }}</div>
                <div class="vc-location">📍 {{ v.location }}</div>
                <div class="vc-time">出发 {{ v.onlineTime }} · 预返 {{ v.estimatedReturn }}</div>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane label="消纳核验" name="disposal">
            <el-table :data="disposalRecords" stripe>
              <el-table-column prop="id" label="记录号" width="90" />
              <el-table-column prop="orderId" label="工单号" width="85" />
              <el-table-column prop="plate" label="车牌" width="110" />
              <el-table-column prop="loadTon" label="土量(吨)" width="80" />
              <el-table-column prop="site" label="消纳场所" width="150" />
              <el-table-column prop="disposalTime" label="消纳时间" width="145" />
              <el-table-column prop="certNo" label="回单编号" width="140" />
              <el-table-column label="核验状态" width="90">
                <template #default="{ row }">
                  <el-tag :type="row.verifyStatus === '已核验' ? 'success' : 'warning'" size="small">{{ row.verifyStatus }}</el-tag>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </div>

      <div class="right-col">
        <div class="content-card">
          <div class="chart-title">外运量趋势（近7日）</div>
          <div ref="trendRef" style="height: 200px" />
        </div>
        <div class="content-card env-card">
          <div class="chart-title">环保合规状态</div>
          <div class="env-items">
            <div class="env-item ok"><el-icon><CircleCheck /></el-icon> 运输路线：已备案</div>
            <div class="env-item ok"><el-icon><CircleCheck /></el-icon> 消纳场地：全部合规</div>
            <div class="env-item ok"><el-icon><CircleCheck /></el-icon> 联单追溯：100%覆盖</div>
            <div class="env-item ok"><el-icon><CircleCheck /></el-icon> 车辆密封：全部合格</div>
            <div class="env-item ok"><el-icon><CircleCheck /></el-icon> GPS追踪：在线正常</div>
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
.main-layout { display: flex; gap: 14px; }
.flex-1 { flex: 1; }
.content-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.chart-title { font-size: 14px; font-weight: 600; color: #303133; margin-bottom: 8px; }
.right-col { width: 300px; flex-shrink: 0; display: flex; flex-direction: column; gap: 14px; }
.vehicle-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.vc-card { border-radius: 8px; padding: 12px; border: 1.5px solid #ebeef5; }
.vc-card.driving { border-color: #93c5fd; background: #eff6ff; }
.vc-card.unloading { border-color: #fcd34d; background: #fffbeb; }
.vc-card.returning { border-color: #86efac; background: #f0fdf4; }
.vc-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.vc-plate { font-size: 14px; font-weight: 700; color: #303133; }
.vc-driver { font-size: 12px; color: #606266; margin-bottom: 3px; }
.vc-route { font-size: 11px; color: #909399; margin-bottom: 2px; }
.vc-location { font-size: 12px; color: #0ea5e9; margin-bottom: 2px; }
.vc-time { font-size: 11px; color: #94a3b8; }
.env-card { margin-top: 0; }
.env-items { display: flex; flex-direction: column; gap: 8px; }
.env-item { display: flex; align-items: center; gap: 6px; font-size: 13px; color: #303133; }
.env-item.ok { color: #10b981; }
.env-item.ok .el-icon { color: #10b981; }
</style>

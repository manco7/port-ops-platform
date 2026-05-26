<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import CargoBizLinks from '@/components/CargoBizLinks.vue'

const activeTab = ref('lots')
const stockRef = ref<HTMLDivElement>()
let stockChart: echarts.ECharts | null = null

const kpis = ref([
  { label: '在港货量', value: '68,420', unit: '吨', color: '#0ea5e9' },
  { label: '今日卸船量', value: '4,860', unit: '吨', color: '#10b981' },
  { label: '今日装船量', value: '2,340', unit: '吨', color: '#6366f1' },
  { label: '堆场占用率', value: '72', unit: '%', color: '#f59e0b' },
  { label: '在港批次', value: 18, unit: '批', color: '#14b8a6' },
  { label: '当前作业船', value: 4, unit: '艘', color: '#ef4444' },
])

const cargoLots = ref([
  { id: 'BLK001', cargoName: '澳洲铁矿石', customer: '华钢集团', vessel: '海龙2003', totalTon: 56000, arrivedTon: 48000, yardArea: 'A区', lotStatus: '卸货中', inDate: '2024-05-18', grade: 'PB粉矿' },
  { id: 'BLK002', cargoName: '大同煤炭', customer: '北方能源', vessel: '港运1001', totalTon: 12000, arrivedTon: 12000, yardArea: 'B区', lotStatus: '在港', inDate: '2024-05-16', grade: '5500K' },
  { id: 'BLK003', cargoName: '东北大豆', customer: '粮贸公司', vessel: '天洋0088', totalTon: 8500, arrivedTon: 0, yardArea: '待分配', lotStatus: '待靠泊', inDate: '---', grade: 'A级' },
  { id: 'BLK004', cargoName: '美国玉米', customer: '饲料集团', vessel: '丽星088', totalTon: 18000, arrivedTon: 6000, yardArea: 'C区', lotStatus: '卸货中', inDate: '2024-05-19', grade: '普通级' },
  { id: 'BLK005', cargoName: '哈萨克铁矿石', customer: '华钢集团', vessel: '振兴2201', totalTon: 30000, arrivedTon: 30000, yardArea: 'A区', lotStatus: '待装船', inDate: '2024-05-14', grade: '球团矿' },
])

const measurements = ref([
  { id: 'WM001', lotId: 'BLK001', vehicle: '粤B A1234', driver: '张三', grossWeight: 65420, tare: 22000, net: 43420, time: '09:15', status: '已审核' },
  { id: 'WM002', lotId: 'BLK001', vehicle: '粤B B5678', driver: '李四', grossWeight: 71300, tare: 22500, net: 48800, time: '09:28', status: '已审核' },
  { id: 'WM003', lotId: 'BLK002', vehicle: '粤B C9012', driver: '王五', grossWeight: 68900, tare: 21800, net: 47100, time: '09:42', status: '待审核' },
  { id: 'WM004', lotId: 'BLK004', vehicle: '粤B D3456', driver: '赵六', grossWeight: 75200, tare: 23000, net: 52200, time: '10:05', status: '已审核' },
])

function initStockChart() {
  if (!stockRef.value) return
  stockChart = echarts.init(stockRef.value)
  stockChart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c} 吨 ({d}%)' },
    legend: { orient: 'vertical', left: 12, top: 'center', textStyle: { fontSize: 12 } },
    series: [{
      type: 'pie',
      radius: ['45%', '72%'],
      center: ['60%', '50%'],
      data: [
        { name: '铁矿石', value: 38000, itemStyle: { color: '#ef4444' } },
        { name: '煤炭', value: 12000, itemStyle: { color: '#374151' } },
        { name: '大豆', value: 8500, itemStyle: { color: '#f59e0b' } },
        { name: '玉米', value: 6000, itemStyle: { color: '#f9c74f' } },
        { name: '其他', value: 3920, itemStyle: { color: '#94a3b8' } },
      ],
      label: { formatter: '{b}\n{c}吨', fontSize: 11 },
    }],
  })
}

onMounted(() => { initStockChart(); window.addEventListener('resize', () => stockChart?.resize()) })
onUnmounted(() => stockChart?.dispose())
</script>

<template>
  <div class="page">
    <CargoBizLinks biz-type="BULK" title="散杂货业务" />
    <div class="kpi-row">
      <div v-for="k in kpis" :key="k.label" class="kpi-card">
        <div class="kpi-val" :style="{ color: k.color }">{{ k.value }}<span class="kpi-unit">{{ k.unit }}</span></div>
        <div class="kpi-lbl">{{ k.label }}</div>
      </div>
    </div>

    <div class="mid-layout">
      <div class="content-card flex-1">
        <el-tabs v-model="activeTab">
          <el-tab-pane label="货批管理" name="lots">
            <el-table :data="cargoLots" stripe>
              <el-table-column prop="id" label="货批号" width="90" />
              <el-table-column prop="cargoName" label="货物名称" width="110" />
              <el-table-column prop="customer" label="货主" width="100" />
              <el-table-column prop="vessel" label="船名" width="100" />
              <el-table-column prop="grade" label="品质/规格" width="90" />
              <el-table-column label="到港量/总量(吨)" width="140">
                <template #default="{ row }">
                  <div>
                    <el-progress
                      :percentage="row.totalTon > 0 ? Math.round((row.arrivedTon / row.totalTon) * 100) : 0"
                      :stroke-width="6"
                      :show-text="false"
                    />
                    <span style="font-size:11px;color:#606266">{{ row.arrivedTon.toLocaleString() }} / {{ row.totalTon.toLocaleString() }}</span>
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="yardArea" label="堆放区域" width="80" />
              <el-table-column label="状态" width="80">
                <template #default="{ row }">
                  <el-tag
                    :type="row.lotStatus === '卸货中' ? 'primary' : row.lotStatus === '在港' ? 'success' : row.lotStatus === '待装船' ? 'warning' : 'info'"
                    size="small"
                  >{{ row.lotStatus }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="inDate" label="到场日期" width="110" />
              <el-table-column label="操作">
                <template #default>
                  <el-button link type="primary" size="small">详情</el-button>
                  <el-button link type="success" size="small">作业</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>

          <el-tab-pane label="过磅记录" name="measurements">
            <el-table :data="measurements" stripe>
              <el-table-column prop="id" label="过磅单号" width="90" />
              <el-table-column prop="lotId" label="货批号" width="90" />
              <el-table-column prop="vehicle" label="车牌" width="100" />
              <el-table-column prop="driver" label="司机" width="70" />
              <el-table-column prop="grossWeight" label="毛重(kg)" width="100">
                <template #default="{ row }">{{ row.grossWeight.toLocaleString() }}</template>
              </el-table-column>
              <el-table-column prop="tare" label="皮重(kg)" width="100">
                <template #default="{ row }">{{ row.tare.toLocaleString() }}</template>
              </el-table-column>
              <el-table-column prop="net" label="净重(kg)" width="100">
                <template #default="{ row }">
                  <span style="font-weight:600;color:#0ea5e9">{{ row.net.toLocaleString() }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="time" label="时间" width="70" />
              <el-table-column label="状态" width="80">
                <template #default="{ row }">
                  <el-tag :type="row.status === '已审核' ? 'success' : 'warning'" size="small">{{ row.status }}</el-tag>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </div>

      <div class="content-card chart-card">
        <div class="chart-title">库存货种分布</div>
        <div ref="stockRef" style="height: 220px" />
        <div class="yard-table">
          <div class="yt-title">堆场实时情况</div>
          <div v-for="a in [{ area: 'A区', cap: 30000, used: 22000, cargo: '铁矿石' }, { area: 'B区', cap: 20000, used: 12000, cargo: '煤炭' }, { area: 'C区', cap: 18000, used: 10800, cargo: '粮食' }, { area: 'D区', cap: 15000, used: 6420, cargo: '混合' }]" :key="a.area" class="yt-row">
            <span class="yt-area">{{ a.area }}</span>
            <div class="yt-bar-bg">
              <div class="yt-bar-fill" :style="{ width: (a.used / a.cap * 100) + '%', background: a.used / a.cap > 0.8 ? '#ef4444' : '#0ea5e9' }" />
            </div>
            <span class="yt-pct">{{ Math.round(a.used / a.cap * 100) }}%</span>
            <span class="yt-cargo">{{ a.cargo }}</span>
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
.mid-layout { display: flex; gap: 14px; }
.flex-1 { flex: 1; }
.content-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.chart-card { width: 300px; flex-shrink: 0; }
.chart-title { font-size: 14px; font-weight: 600; color: #303133; margin-bottom: 8px; }
.yard-table { margin-top: 10px; }
.yt-title { font-size: 13px; font-weight: 600; color: #303133; margin-bottom: 8px; }
.yt-row { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.yt-area { font-size: 12px; font-weight: 600; color: #303133; width: 28px; }
.yt-bar-bg { flex: 1; height: 8px; background: #f0f0f0; border-radius: 4px; overflow: hidden; }
.yt-bar-fill { height: 100%; border-radius: 4px; transition: width 0.5s; }
.yt-pct { font-size: 11px; color: #606266; width: 34px; text-align: right; }
.yt-cargo { font-size: 11px; color: #909399; width: 40px; }
</style>

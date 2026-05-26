<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import { ElMessage } from 'element-plus'
import CargoBizLinks from '@/components/CargoBizLinks.vue'

const trendRef = ref<HTMLDivElement>()
let trendChart: echarts.ECharts | null = null
let refreshTimer: ReturnType<typeof setInterval>

const silos = ref([
  { id: 'S01', name: '1号筒仓', cargo: '小麦', capacity: 5000, current: 3820, temp: 18.2, humidity: 12.5, status: 'NORMAL', color: '#f59e0b', inDate: '2024-05-08', customer: '粮贸公司', alert: null },
  { id: 'S02', name: '2号筒仓', cargo: '玉米', capacity: 5000, current: 4650, temp: 19.8, humidity: 13.2, status: 'WARN', color: '#f97316', inDate: '2024-05-12', customer: '饲料集团', alert: '温度偏高' },
  { id: 'S03', name: '3号筒仓', cargo: '大豆', capacity: 8000, current: 2400, temp: 17.1, humidity: 11.8, status: 'NORMAL', color: '#84cc16', inDate: '2024-05-16', customer: '粮贸公司', alert: null },
  { id: 'S04', name: '4号筒仓', cargo: '大麦', capacity: 8000, current: 7200, temp: 18.6, humidity: 12.9, status: 'NORMAL', color: '#d97706', inDate: '2024-05-10', customer: '啤酒集团', alert: null },
  { id: 'S05', name: '5号筒仓', cargo: '水稻', capacity: 6000, current: 1200, temp: 16.4, humidity: 11.2, status: 'NORMAL', color: '#eab308', inDate: '2024-05-19', customer: '米业公司', alert: null },
  { id: 'S06', name: '6号筒仓', cargo: '(空)', capacity: 5000, current: 0, temp: 22.0, humidity: 10.1, status: 'EMPTY', color: '#94a3b8', inDate: '---', customer: '---', alert: null },
  { id: 'S07', name: '7号筒仓', cargo: '豆粕', capacity: 4000, current: 3100, temp: 20.2, humidity: 14.6, status: 'WARN', color: '#78716c', inDate: '2024-05-14', customer: '饲料集团', alert: '湿度偏高' },
  { id: 'S08', name: '8号筒仓', cargo: '菜籽', capacity: 4000, current: 2800, temp: 17.8, humidity: 12.0, status: 'NORMAL', color: '#fbbf24', inDate: '2024-05-17', customer: '油脂公司', alert: null },
])

const selectedSilo = ref(silos.value[0].id)
const currentSilo = ref(silos.value[0])

function selectSilo(silo: typeof silos.value[0]) {
  selectedSilo.value = silo.id
  currentSilo.value = silo
}

function fillPct(silo: typeof silos.value[0]) {
  return silo.capacity > 0 ? Math.round((silo.current / silo.capacity) * 100) : 0
}

function getFillColor(silo: typeof silos.value[0]) {
  const pct = fillPct(silo)
  if (silo.status === 'EMPTY') return '#1e293b'
  if (pct > 90) return '#ef4444'
  if (silo.status === 'WARN') return '#f97316'
  return silo.color
}

function initTrendChart() {
  if (!trendRef.value) return
  trendChart = echarts.init(trendRef.value)
  trendChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['库存(吨)', '温度(°C)'], top: 4, textStyle: { fontSize: 11, color: '#94a3b8' } },
    grid: { left: 44, right: 44, top: 36, bottom: 30 },
    xAxis: { type: 'category', data: ['5/14', '5/15', '5/16', '5/17', '5/18', '5/19', '5/20'], axisLabel: { fontSize: 11, color: '#64748b' }, axisLine: { lineStyle: { color: '#1e293b' } } },
    yAxis: [
      { type: 'value', name: '吨', axisLabel: { fontSize: 11, color: '#64748b' }, splitLine: { lineStyle: { color: '#1e293b', type: 'dashed' } } },
      { type: 'value', name: '°C', max: 30, axisLabel: { fontSize: 11, color: '#64748b' } },
    ],
    series: [
      { name: '库存(吨)', type: 'bar', data: [2100, 2800, 3200, 3600, 3820, 3820, 3820], barMaxWidth: 22, itemStyle: { color: '#f59e0b', borderRadius: [4, 4, 0, 0] } },
      { name: '温度(°C)', type: 'line', yAxisIndex: 1, data: [17.2, 17.8, 18.0, 18.2, 18.5, 18.3, 18.2], smooth: true, lineStyle: { color: '#ef4444', width: 2 }, itemStyle: { color: '#ef4444' }, symbol: 'circle', symbolSize: 5 },
    ],
  })
  window.addEventListener('resize', () => trendChart?.resize())
}

onMounted(() => {
  initTrendChart()
  refreshTimer = setInterval(() => {
    silos.value.forEach(s => {
      if (s.status !== 'EMPTY') {
        s.temp = parseFloat((s.temp + (Math.random() - 0.5) * 0.2).toFixed(1))
        s.humidity = parseFloat((s.humidity + (Math.random() - 0.5) * 0.1).toFixed(1))
      }
    })
  }, 3000)
})
onUnmounted(() => { clearInterval(refreshTimer); trendChart?.dispose() })

function handleAlarm(silo: typeof silos.value[0]) {
  ElMessage.warning(`已发送 ${silo.name} 异常预警至管理员`)
}
</script>

<template>
  <div class="silo-page">
    <CargoBizLinks biz-type="BULK" title="筒仓存储（散粮）" />
    <!-- 总览KPI -->
    <div class="kpi-row">
      <div v-for="k in [
        { label: '筒仓总容量', value: silos.reduce((a, s) => a + s.capacity, 0).toLocaleString(), unit: '吨', color: '#0ea5e9' },
        { label: '当前总库存', value: silos.reduce((a, s) => a + s.current, 0).toLocaleString(), unit: '吨', color: '#f59e0b' },
        { label: '综合利用率', value: Math.round(silos.reduce((a, s) => a + s.current, 0) / silos.reduce((a, s) => a + s.capacity, 0) * 100), unit: '%', color: '#10b981' },
        { label: '告警筒仓', value: silos.filter(s => s.status === 'WARN').length, unit: '座', color: '#ef4444' },
        { label: '空置筒仓', value: silos.filter(s => s.status === 'EMPTY').length, unit: '座', color: '#94a3b8' },
      ]" :key="k.label" class="kpi-card">
        <div class="kpi-val" :style="{ color: k.color }">{{ k.value }}<span class="kpi-unit">{{ k.unit }}</span></div>
        <div class="kpi-lbl">{{ k.label }}</div>
      </div>
    </div>

    <div class="main-layout">
      <!-- 筒仓可视化区 -->
      <div class="silo-visual-area">
        <div class="sv-title">筒仓群实时存储状态</div>
        <div class="silo-row">
          <div
            v-for="silo in silos"
            :key="silo.id"
            class="silo-unit"
            :class="{ selected: selectedSilo === silo.id, warn: silo.status === 'WARN' }"
            @click="selectSilo(silo)"
          >
            <!-- 筒仓顶部锥 -->
            <div class="silo-top-cone" :style="{ borderBottomColor: getFillColor(silo) }" />

            <!-- 筒仓主体 -->
            <div class="silo-body">
              <!-- 刻度线 -->
              <div class="silo-scale">
                <div v-for="tick in [80, 60, 40, 20]" :key="tick" class="silo-tick" :style="{ bottom: tick + '%' }">
                  <span class="silo-tick-label">{{ tick }}%</span>
                </div>
              </div>

              <!-- 液位填充 -->
              <div
                class="silo-fill"
                :style="{
                  height: fillPct(silo) + '%',
                  background: `linear-gradient(180deg, ${getFillColor(silo)}cc 0%, ${getFillColor(silo)} 100%)`,
                }"
              >
                <!-- 货物纹理 -->
                <div class="silo-surface" :style="{ background: getFillColor(silo) }" />
              </div>

              <!-- 告警图标 -->
              <div v-if="silo.status === 'WARN'" class="silo-alarm-icon">⚠</div>
            </div>

            <!-- 筒仓底部 -->
            <div class="silo-bottom">
              <div class="silo-outlet" :style="{ borderTopColor: getFillColor(silo) }" />
            </div>

            <!-- 信息 -->
            <div class="silo-info">
              <div class="si-name">{{ silo.name }}</div>
              <div class="si-cargo" :style="{ color: getFillColor(silo) }">{{ silo.cargo }}</div>
              <div class="si-pct" :style="{ color: silo.status === 'WARN' ? '#f97316' : '#e2e8f0' }">
                {{ fillPct(silo) }}%
              </div>
              <div class="si-ton">{{ silo.current.toLocaleString() }}t</div>
            </div>
          </div>
        </div>

        <!-- 标注尺 -->
        <div class="yard-ruler">
          <span>0%</span>
          <span>25%</span>
          <span>50%</span>
          <span>75%</span>
          <span>100%</span>
        </div>

        <!-- 趋势图 -->
        <div class="trend-section">
          <div class="ts-title">{{ currentSilo.name }} - 库存及温度趋势</div>
          <div ref="trendRef" style="height: 180px" />
        </div>
      </div>

      <!-- 右侧详情面板 -->
      <div class="detail-panel">
        <div class="dp-title">筒仓详情</div>

        <div
          v-for="silo in silos"
          :key="silo.id"
          class="silo-detail-card"
          :class="{ selected: selectedSilo === silo.id, warn: silo.status === 'WARN', empty: silo.status === 'EMPTY' }"
          @click="selectSilo(silo)"
        >
          <div class="sdc-header">
            <span class="sdc-name">{{ silo.name }}</span>
            <el-tag :type="silo.status === 'WARN' ? 'warning' : silo.status === 'EMPTY' ? 'info' : 'success'" size="small">
              {{ silo.status === 'WARN' ? '预警' : silo.status === 'EMPTY' ? '空仓' : '正常' }}
            </el-tag>
          </div>
          <div class="sdc-cargo">
            <span class="sdc-cargo-name" :style="{ color: getFillColor(silo) }">{{ silo.cargo }}</span>
            <span class="sdc-customer">{{ silo.customer }}</span>
          </div>
          <!-- 容量进度条 -->
          <div class="sdc-progress">
            <div class="sdc-bar">
              <div
                class="sdc-fill"
                :style="{
                  width: fillPct(silo) + '%',
                  background: fillPct(silo) > 90 ? '#ef4444' : getFillColor(silo),
                }"
              />
            </div>
            <span class="sdc-pct">{{ fillPct(silo) }}%</span>
          </div>
          <div class="sdc-metrics">
            <div class="sdc-metric">
              <span class="sdcm-lbl">库存</span>
              <span class="sdcm-val" :style="{ color: getFillColor(silo) }">{{ silo.current.toLocaleString() }}t</span>
            </div>
            <div class="sdc-metric">
              <span class="sdcm-lbl">温度</span>
              <span class="sdcm-val" :style="{ color: silo.temp > 20 ? '#ef4444' : '#10b981' }">{{ silo.temp }}°C</span>
            </div>
            <div class="sdc-metric">
              <span class="sdcm-lbl">湿度</span>
              <span class="sdcm-val" :style="{ color: silo.humidity > 14 ? '#f59e0b' : '#10b981' }">{{ silo.humidity }}%</span>
            </div>
          </div>
          <div v-if="silo.alert" class="sdc-alert">
            <el-button type="warning" link size="small" @click.stop="handleAlarm(silo)">⚠ {{ silo.alert }} - 点击预警</el-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.silo-page { padding: 2px; display: flex; flex-direction: column; gap: 14px; background: #0d1117; min-height: 100%; color: #e2e8f0; }

.kpi-row { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; }
.kpi-card { background: rgba(255,255,255,0.04); border-radius: 8px; padding: 14px; border: 1px solid rgba(255,255,255,0.07); }
.kpi-val { font-size: 22px; font-weight: 700; }
.kpi-unit { font-size: 12px; font-weight: 400; margin-left: 2px; opacity: 0.7; }
.kpi-lbl { font-size: 12px; color: #64748b; margin-top: 4px; }

.main-layout { display: flex; gap: 14px; flex: 1; }
.silo-visual-area { flex: 1; background: rgba(255,255,255,0.02); border-radius: 10px; padding: 16px; border: 1px solid rgba(255,255,255,0.06); }
.sv-title { font-size: 14px; font-weight: 600; color: #94a3b8; margin-bottom: 20px; }

.silo-row { display: flex; gap: 16px; justify-content: flex-start; overflow-x: auto; padding-bottom: 8px; }

.silo-unit {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  transition: transform 0.2s;
  flex-shrink: 0;
  width: 72px;
}

.silo-unit:hover { transform: translateY(-4px); }
.silo-unit.selected { filter: drop-shadow(0 0 8px #0ea5e9); }
.silo-unit.warn { animation: warnPulse 2s infinite; }

.silo-top-cone {
  width: 0;
  height: 0;
  border-left: 24px solid transparent;
  border-right: 24px solid transparent;
  border-bottom-width: 20px;
  border-bottom-style: solid;
  opacity: 0.6;
}

.silo-body {
  width: 48px;
  height: 140px;
  border: 2px solid rgba(255,255,255,0.1);
  border-radius: 4px 4px 0 0;
  background: #111827;
  position: relative;
  overflow: hidden;
}

.silo-scale { position: absolute; top: 0; left: 0; right: 0; bottom: 0; pointer-events: none; }
.silo-tick {
  position: absolute;
  left: 0;
  right: 0;
  border-top: 1px dashed rgba(255,255,255,0.08);
}
.silo-tick-label {
  position: absolute;
  right: 2px;
  top: -10px;
  font-size: 7px;
  color: rgba(255,255,255,0.2);
}

.silo-fill {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  transition: height 1s ease;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
}

.silo-surface {
  height: 6px;
  opacity: 0.8;
  background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.3) 50%, transparent 100%);
}

.silo-alarm-icon {
  position: absolute;
  top: 6px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 14px;
  z-index: 10;
  animation: bounce 1s infinite;
}

.silo-bottom { }
.silo-outlet {
  width: 0;
  height: 0;
  border-left: 12px solid transparent;
  border-right: 12px solid transparent;
  border-top-width: 10px;
  border-top-style: solid;
  opacity: 0.4;
  margin: 0 auto;
}

.silo-info { text-align: center; margin-top: 6px; }
.si-name { font-size: 10px; color: #64748b; margin-bottom: 2px; }
.si-cargo { font-size: 11px; font-weight: 600; margin-bottom: 1px; }
.si-pct { font-size: 14px; font-weight: 700; }
.si-ton { font-size: 10px; color: #64748b; }

.yard-ruler { display: flex; justify-content: space-between; padding: 4px 36px; margin-bottom: 6px; }
.yard-ruler span { font-size: 10px; color: #334155; }

.trend-section { margin-top: 14px; background: rgba(255,255,255,0.03); border-radius: 8px; padding: 12px; }
.ts-title { font-size: 13px; font-weight: 600; color: #94a3b8; margin-bottom: 8px; }

.detail-panel { width: 240px; flex-shrink: 0; overflow-y: auto; max-height: 600px; }
.dp-title { font-size: 14px; font-weight: 600; color: #94a3b8; margin-bottom: 10px; }

.silo-detail-card {
  background: rgba(255,255,255,0.03);
  border-radius: 8px;
  padding: 10px;
  margin-bottom: 8px;
  border: 1px solid rgba(255,255,255,0.06);
  cursor: pointer;
  transition: border-color 0.2s;
}

.silo-detail-card.selected { border-color: #0ea5e9; background: rgba(14,165,233,0.06); }
.silo-detail-card.warn { border-color: rgba(249,115,22,0.3); }

.sdc-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; }
.sdc-name { font-size: 13px; font-weight: 600; color: #e2e8f0; }
.sdc-cargo { display: flex; justify-content: space-between; margin-bottom: 5px; }
.sdc-cargo-name { font-size: 12px; font-weight: 500; }
.sdc-customer { font-size: 11px; color: #64748b; }
.sdc-progress { display: flex; align-items: center; gap: 6px; margin-bottom: 5px; }
.sdc-bar { flex: 1; height: 6px; background: rgba(255,255,255,0.06); border-radius: 3px; overflow: hidden; }
.sdc-fill { height: 100%; border-radius: 3px; transition: width 0.5s; }
.sdc-pct { font-size: 11px; font-weight: 600; color: #e2e8f0; width: 32px; text-align: right; }
.sdc-metrics { display: flex; gap: 8px; }
.sdc-metric { flex: 1; }
.sdcm-lbl { font-size: 10px; color: #64748b; display: block; }
.sdcm-val { font-size: 12px; font-weight: 600; }
.sdc-alert { margin-top: 5px; }

@keyframes warnPulse { 0%, 100% { filter: none; } 50% { filter: drop-shadow(0 0 6px #f97316); } }
@keyframes bounce { 0%, 100% { transform: translateX(-50%) translateY(0); } 50% { transform: translateX(-50%) translateY(-4px); } }
</style>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { demoIotEnergyFeed, syncIotEnergyToCost } from '@/demo/store'

const router = useRouter()

interface Device {
  id: string
  code: string
  name: string
  type: string
  protocol: string
  location: string
  onlineStatus: 'ONLINE' | 'OFFLINE' | 'FAULT'
  lastOnlineAt: string
  latestValue: string
  latestUnit: string
}

const typeOptions = ['全部', '地磅', '道闸', '摄像头', 'PLC', '环保设备', 'AIS接收']
const selectedType = ref('全部')

const devices = ref<Device[]>([
  { id: '1', code: 'WB-001', name: '1号地磅', type: '地磅', protocol: 'TCP', location: '主入口', onlineStatus: 'ONLINE', lastOnlineAt: '22:55:01', latestValue: '0.00', latestUnit: 't' },
  { id: '2', code: 'WB-002', name: '2号地磅', type: '地磅', protocol: 'TCP', location: '主入口', onlineStatus: 'ONLINE', lastOnlineAt: '22:55:01', latestValue: '32.46', latestUnit: 't' },
  { id: '3', code: 'WB-003', name: '3号地磅', type: '地磅', protocol: 'TCP', location: '侧门', onlineStatus: 'ONLINE', lastOnlineAt: '22:55:00', latestValue: '28.75', latestUnit: 't' },
  { id: '4', code: 'WB-004', name: '4号地磅', type: '地磅', protocol: 'TCP', location: '侧门', onlineStatus: 'FAULT', lastOnlineAt: '22:10:33', latestValue: '---', latestUnit: '' },
  { id: '5', code: 'GATE-IN-01', name: '1号入口道闸', type: '道闸', protocol: 'MQTT', location: '主入口', onlineStatus: 'ONLINE', lastOnlineAt: '22:55:02', latestValue: '开', latestUnit: '' },
  { id: '6', code: 'GATE-IN-02', name: '2号入口道闸', type: '道闸', protocol: 'MQTT', location: '主入口', onlineStatus: 'ONLINE', lastOnlineAt: '22:55:02', latestValue: '开', latestUnit: '' },
  { id: '7', code: 'GATE-IN-03', name: '3号入口道闸', type: '道闸', protocol: 'MQTT', location: '侧门', onlineStatus: 'OFFLINE', lastOnlineAt: '20:30:00', latestValue: '---', latestUnit: '' },
  { id: '8', code: 'GATE-OUT-01', name: '1号出口道闸', type: '道闸', protocol: 'MQTT', location: '主出口', onlineStatus: 'ONLINE', lastOnlineAt: '22:55:01', latestValue: '关', latestUnit: '' },
  { id: '9', code: 'GATE-OUT-02', name: '2号出口道闸', type: '道闸', protocol: 'MQTT', location: '主出口', onlineStatus: 'FAULT', lastOnlineAt: '21:55:12', latestValue: '---', latestUnit: '' },
  { id: '10', code: 'CAM-YARD-01', name: '堆场1摄像头', type: '摄像头', protocol: 'RTSP', location: '煤炭堆场', onlineStatus: 'ONLINE', lastOnlineAt: '22:55:03', latestValue: '正常', latestUnit: '' },
  { id: '11', code: 'CAM-YARD-02', name: '堆场2摄像头', type: '摄像头', protocol: 'RTSP', location: '矿石堆场', onlineStatus: 'ONLINE', lastOnlineAt: '22:55:03', latestValue: '正常', latestUnit: '' },
  { id: '12', code: 'CAM-GATE-01', name: '门口摄像头1', type: '摄像头', protocol: 'RTSP', location: '主入口', onlineStatus: 'ONLINE', lastOnlineAt: '22:55:03', latestValue: '正常', latestUnit: '' },
  { id: '13', code: 'PLC-CRANE-01', name: '1号吊机PLC', type: 'PLC', protocol: 'OPC-UA', location: '1号泊位', onlineStatus: 'ONLINE', lastOnlineAt: '22:55:00', latestValue: '运行', latestUnit: '' },
  { id: '14', code: 'PLC-CRANE-02', name: '2号吊机PLC', type: 'PLC', protocol: 'OPC-UA', location: '2号泊位', onlineStatus: 'ONLINE', lastOnlineAt: '22:55:00', latestValue: '运行', latestUnit: '' },
  { id: '15', code: 'PLC-BELT-01', name: '传送带PLC', type: 'PLC', protocol: 'Modbus', location: '码头', onlineStatus: 'OFFLINE', lastOnlineAt: '19:00:00', latestValue: '---', latestUnit: '' },
  { id: '16', code: 'ENV-AIR-01', name: '扬尘监测仪', type: '环保设备', protocol: 'HTTP', location: '煤炭堆场', onlineStatus: 'ONLINE', lastOnlineAt: '22:55:00', latestValue: '168', latestUnit: 'μg/m³' },
  { id: '17', code: 'ENV-NOISE-01', name: '噪声监测仪', type: '环保设备', protocol: 'HTTP', location: '码头', onlineStatus: 'ONLINE', lastOnlineAt: '22:55:00', latestValue: '63.4', latestUnit: 'dB' },
  { id: '18', code: 'AIS-RX-01', name: 'AIS接收机', type: 'AIS接收', protocol: 'NMEA', location: '控制室', onlineStatus: 'ONLINE', lastOnlineAt: '22:55:05', latestValue: '12艘', latestUnit: '' },
])

const onlineCount = computed(() => devices.value.filter((d) => d.onlineStatus === 'ONLINE').length)
const offlineCount = computed(() => devices.value.filter((d) => d.onlineStatus === 'OFFLINE').length)
const faultCount = computed(() => devices.value.filter((d) => d.onlineStatus === 'FAULT').length)
const onlineRate = computed(() => Math.round((onlineCount.value / devices.value.length) * 100))

const filtered = computed(() =>
  selectedType.value === '全部'
    ? devices.value
    : devices.value.filter((d) => d.type === selectedType.value),
)

const statusConfig = {
  ONLINE: { label: '在线', color: '#10b981', bg: '#d1fae5' },
  OFFLINE: { label: '离线', color: '#94a3b8', bg: '#f1f5f9' },
  FAULT: { label: '故障', color: '#ef4444', bg: '#fee2e2' },
}

// 模拟实时遥测波动
let pollTimer: ReturnType<typeof setInterval>

onMounted(() => {
  pollTimer = setInterval(() => {
    devices.value.forEach((d) => {
      if (d.onlineStatus === 'ONLINE') {
        if (d.type === '地磅' && d.latestValue !== '0.00') {
          const base = parseFloat(d.latestValue) || 30
          d.latestValue = Math.max(0, base + (Math.random() - 0.5) * 0.1).toFixed(2)
        }
        if (d.type === '环保设备') {
          const base = parseFloat(d.latestValue) || 100
          d.latestValue = Math.max(0, base + (Math.random() - 0.5) * 2).toFixed(1)
        }
        d.lastOnlineAt = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      }
    })
  }, 3000)
})

onUnmounted(() => {
  clearInterval(pollTimer)
})

function pushCraneEnergyToCost() {
  const amount = syncIotEnergyToCost('1号门机', 186, 0.82)
  ElMessage.success(`门机能耗已写入成本口径，约 ¥${amount.toLocaleString()}`)
}

function goCostAnalysis() {
  router.push('/cost/analysis')
}
</script>

<template>
  <div class="page">
    <el-alert
      v-if="demoIotEnergyFeed"
      type="success"
      :closable="false"
      show-icon
      style="margin-bottom:10px"
    >
      <template #title>
        已同步 {{ demoIotEnergyFeed.device }} 能耗 {{ demoIotEnergyFeed.kwh }} kWh → 成本约 ¥{{ demoIotEnergyFeed.amount.toLocaleString() }}
        <el-button link type="primary" size="small" @click="goCostAnalysis">查看成本分析 →</el-button>
      </template>
    </el-alert>

    <div class="iot-actions">
      <el-button size="small" type="primary" plain @click="pushCraneEnergyToCost">同步门机能耗至成本</el-button>
      <el-button size="small" plain @click="goCostAnalysis">成本分析</el-button>
    </div>

    <!-- 顶部汇总 -->
    <div class="summary-bar">
      <div class="sum-item">
        <div class="sum-num">{{ devices.length }}</div>
        <div class="sum-lbl">设备总数</div>
      </div>
      <div class="sum-divider" />
      <div class="sum-item">
        <div class="sum-num" style="color: #10b981">{{ onlineCount }}</div>
        <div class="sum-lbl">在线</div>
      </div>
      <div class="sum-divider" />
      <div class="sum-item">
        <div class="sum-num" style="color: #94a3b8">{{ offlineCount }}</div>
        <div class="sum-lbl">离线</div>
      </div>
      <div class="sum-divider" />
      <div class="sum-item">
        <div class="sum-num" style="color: #ef4444">{{ faultCount }}</div>
        <div class="sum-lbl">故障</div>
      </div>
      <div class="sum-divider" />
      <div class="sum-item">
        <div class="sum-num" style="color: #0ea5e9">{{ onlineRate }}%</div>
        <div class="sum-lbl">在线率</div>
      </div>
      <div style="flex: 1" />
      <el-progress
        :percentage="onlineRate"
        :stroke-width="14"
        style="width: 200px"
        color="#10b981"
      />
    </div>

    <!-- 筛选栏 -->
    <div class="filter-bar">
      <el-radio-group v-model="selectedType" size="small">
        <el-radio-button v-for="t in typeOptions" :key="t" :value="t">{{ t }}</el-radio-button>
      </el-radio-group>
    </div>

    <!-- 设备卡片网格 -->
    <div class="device-grid">
      <div
        v-for="d in filtered"
        :key="d.id"
        class="device-card"
        :class="{ fault: d.onlineStatus === 'FAULT', offline: d.onlineStatus === 'OFFLINE' }"
      >
        <div class="dc-header">
          <span class="dc-name">{{ d.name }}</span>
          <div
            class="dc-status"
            :style="{ background: statusConfig[d.onlineStatus].bg, color: statusConfig[d.onlineStatus].color }"
          >
            <span
              class="dc-dot"
              :style="{ background: statusConfig[d.onlineStatus].color }"
              :class="{ pulse: d.onlineStatus === 'ONLINE' }"
            />
            {{ statusConfig[d.onlineStatus].label }}
          </div>
        </div>
        <div class="dc-code">{{ d.code }}</div>
        <div class="dc-meta">
          <span class="dc-meta-item">
            <el-icon size="11"><Location /></el-icon>
            {{ d.location }}
          </span>
          <span class="dc-meta-item">
            <el-icon size="11"><Connection /></el-icon>
            {{ d.protocol }}
          </span>
        </div>
        <div v-if="d.onlineStatus === 'ONLINE'" class="dc-value">
          <span class="dc-val-num">{{ d.latestValue }}</span>
          <span v-if="d.latestUnit" class="dc-val-unit">{{ d.latestUnit }}</span>
        </div>
        <div class="dc-time">{{ d.lastOnlineAt }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.iot-actions { display: flex; gap: 8px; margin-bottom: 12px; }

.summary-bar {
  background: #fff;
  border-radius: 8px;
  padding: 16px 20px;
  margin-bottom: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
  display: flex;
  align-items: center;
  gap: 20px;
}

.sum-item {
  text-align: center;
}

.sum-num {
  font-size: 24px;
  font-weight: 700;
  line-height: 1;
  color: #303133;
}

.sum-lbl {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.sum-divider {
  width: 1px;
  height: 32px;
  background: #ebeef5;
}

.filter-bar {
  background: #fff;
  border-radius: 8px;
  padding: 12px 16px;
  margin-bottom: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}

.device-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
}

.device-card {
  background: #fff;
  border-radius: 8px;
  padding: 14px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
  border: 1px solid #ebeef5;
  transition: border-color 0.2s, transform 0.2s;
}

.device-card:hover {
  transform: translateY(-2px);
  border-color: #b3d8ff;
}

.device-card.fault {
  border-color: #fca5a5;
  background: #fff8f8;
}

.device-card.offline {
  opacity: 0.65;
}

.dc-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 4px;
}

.dc-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.dc-status {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 10px;
  font-weight: 500;
  flex-shrink: 0;
}

.dc-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
}

.dc-dot.pulse {
  animation: blink 2s ease infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

.dc-code {
  font-size: 11px;
  color: #94a3b8;
  margin-bottom: 6px;
}

.dc-meta {
  display: flex;
  gap: 10px;
  margin-bottom: 8px;
}

.dc-meta-item {
  font-size: 11px;
  color: #94a3b8;
  display: flex;
  align-items: center;
  gap: 2px;
}

.dc-value {
  font-variant-numeric: tabular-nums;
}

.dc-val-num {
  font-size: 20px;
  font-weight: 700;
  color: #0ea5e9;
}

.dc-val-unit {
  font-size: 12px;
  color: #94a3b8;
  margin-left: 3px;
}

.dc-time {
  font-size: 11px;
  color: #c0c4cc;
  margin-top: 4px;
}
</style>

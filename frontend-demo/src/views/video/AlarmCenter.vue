<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  demoAlarms,
  pauseWorkOrderForSafety,
  workOrderPath,
  type DemoAlarm,
  type AlarmSeverity,
  type AlarmStatus,
} from '@/demo/store'
import { pickCfg } from '@/utils/configLookup'

const router = useRouter()

const severityFilter = ref('')
const statusFilter = ref('')

const filtered = computed(() =>
  demoAlarms.value.filter(
    (a) =>
      (!severityFilter.value || a.severity === severityFilter.value) &&
      (!statusFilter.value || a.status === statusFilter.value),
  ),
)

const unhandledCount = computed(() => demoAlarms.value.filter((a) => a.status === 'UNHANDLED').length)
const highCount = computed(() => demoAlarms.value.filter((a) => a.severity === 'HIGH').length)

const severityConfig = {
  HIGH: { label: '高危', type: 'danger' as const },
  MEDIUM: { label: '中级', type: 'warning' as const },
  LOW: { label: '低级', type: 'info' as const },
}

const statusConfig = {
  UNHANDLED: { label: '未处理', type: 'danger' as const },
  HANDLING: { label: '处理中', type: 'warning' as const },
  HANDLED: { label: '已处理', type: 'success' as const },
  IGNORED: { label: '已忽略', type: 'info' as const },
}

const algoLabels: Record<string, string> = {
  helmet_detection: '安全帽检测',
  intrusion_detection: '入侵检测',
  vehicle_speed: '车速检测',
  fire_smoke: '烟火检测',
  vehicle_type: '车型识别',
  fall_detection: '倒地检测',
}

function severityTag(sev: AlarmSeverity) {
  return pickCfg(severityConfig, sev) ?? severityConfig.LOW
}

function statusTag(st: AlarmStatus) {
  return pickCfg(statusConfig, st) ?? statusConfig.UNHANDLED
}

async function handleAlarm(row: DemoAlarm) {
  const pauseHint =
    row.severity === 'HIGH'
      ? '\n\n高危告警将自动暂停关联作业工单（若在港作业中）。'
      : ''
  await ElMessageBox.confirm(`确认处理告警：${row.type}？${pauseHint}`, '处理告警', {
    confirmButtonText: '确认处理',
    cancelButtonText: '取消',
    type: 'warning',
  })
  row.status = 'HANDLED'
  row.handledBy = sessionStorage.getItem('user') || 'admin'
  if (row.severity === 'HIGH') {
    const woNo = pauseWorkOrderForSafety(row)
    if (woNo) {
      ElMessage.warning({
        message: `告警已处理；工单 ${woNo} 已安全暂停`,
        duration: 5000,
      })
      return
    }
  }
  ElMessage.success('告警已处理')
}

function handleIgnore(row: DemoAlarm) {
  row.status = 'IGNORED'
  row.handledBy = sessionStorage.getItem('user') || 'admin'
  ElMessage.info('告警已忽略')
}

function goWorkOrder(row: DemoAlarm) {
  if (!row.linkedWorkOrderNo && !row.linkedShip) return
  router.push(workOrderPath(row.linkedWorkOrderNo, row.linkedShip))
}

function goShipMap(row: DemoAlarm) {
  if (!row.linkedShip) return
  router.push(`/dispatch/ship?ship=${encodeURIComponent(row.linkedShip)}`)
}

const algoStats = computed(() => {
  const map: Record<string, number> = {}
  demoAlarms.value.forEach((a) => {
    map[a.type] = (map[a.type] || 0) + 1
  })
  return Object.entries(map).sort((a, b) => b[1] - a[1])
})
</script>

<template>
  <div class="page">
    <div class="top-bar">
      <div class="alarm-summary">
        <div class="as-item danger">
          <div class="as-num">{{ unhandledCount }}</div>
          <div class="as-lbl">待处理</div>
        </div>
        <div class="as-item high">
          <div class="as-num">{{ highCount }}</div>
          <div class="as-lbl">高危告警</div>
        </div>
        <div class="as-item">
          <div class="as-num">{{ demoAlarms.length }}</div>
          <div class="as-lbl">今日总计</div>
        </div>
      </div>

      <div class="algo-stats">
        <div v-for="[type, count] in algoStats" :key="type" class="algo-item">
          <span class="algo-name">{{ type }}</span>
          <div class="algo-bar-wrap">
            <div
              class="algo-bar"
              :style="{ width: (count / demoAlarms.length) * 100 + '%' }"
            />
          </div>
          <span class="algo-count">{{ count }}</span>
        </div>
      </div>
    </div>

    <div class="table-card">
      <div class="table-header">
        <span class="table-title">AI视频告警列表</span>
        <div class="filters">
          <el-select v-model="severityFilter" placeholder="全部级别" size="small" clearable style="width: 100px">
            <el-option label="高危" value="HIGH" />
            <el-option label="中级" value="MEDIUM" />
            <el-option label="低级" value="LOW" />
          </el-select>
          <el-select v-model="statusFilter" placeholder="全部状态" size="small" clearable style="width: 100px">
            <el-option label="未处理" value="UNHANDLED" />
            <el-option label="处理中" value="HANDLING" />
            <el-option label="已处理" value="HANDLED" />
            <el-option label="已忽略" value="IGNORED" />
          </el-select>
        </div>
      </div>

      <el-table :data="filtered" stripe size="small">
        <el-table-column prop="no" label="告警编号" width="170" />
        <el-table-column label="级别" width="75">
          <template #default="{ row }: { row: DemoAlarm }">
            <el-tag :type="severityTag(row.severity).type" size="small">
              {{ severityTag(row.severity).label }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="type" label="告警类型" width="130" />
        <el-table-column label="算法" width="110">
          <template #default="{ row }: { row: DemoAlarm }">
            <el-tag type="info" size="small">{{ algoLabels[row.algoCode] || row.algoCode }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="camera" label="摄像头" width="130" />
        <el-table-column prop="location" label="位置" width="110" />
        <el-table-column label="关联" width="100">
          <template #default="{ row }: { row: DemoAlarm }">
            <span v-if="row.linkedShip" class="link-ship">{{ row.linkedShip }}</span>
            <span v-else class="muted">—</span>
          </template>
        </el-table-column>
        <el-table-column label="置信度" width="90">
          <template #default="{ row }: { row: DemoAlarm }">
            <span :style="{ color: row.confidence > 0.9 ? '#ef4444' : '#f59e0b' }">
              {{ (row.confidence * 100).toFixed(1) }}%
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="alarmAt" label="告警时间" width="90" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }: { row: DemoAlarm }">
            <el-tag :type="statusTag(row.status).type" size="small">
              {{ statusTag(row.status).label }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="工单" width="120">
          <template #default="{ row }: { row: DemoAlarm }">
            <span v-if="row.linkedWorkOrderNo" class="wo-paused">{{ row.linkedWorkOrderNo }}</span>
            <span v-else-if="row.pauseNote" class="muted">—</span>
            <span v-else class="muted">—</span>
          </template>
        </el-table-column>
        <el-table-column prop="handledBy" label="处理人" width="80">
          <template #default="{ row }: { row: DemoAlarm }">{{ row.handledBy || '---' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }: { row: DemoAlarm }">
            <el-button
              v-if="row.status === 'UNHANDLED'"
              type="primary"
              size="small"
              @click="handleAlarm(row)"
            >
              处理
            </el-button>
            <el-button
              v-if="row.status === 'UNHANDLED'"
              size="small"
              @click="handleIgnore(row)"
            >
              忽略
            </el-button>
            <el-button
              v-if="row.linkedShip"
              size="small"
              link
              type="primary"
              @click="goShipMap(row)"
            >
              地图
            </el-button>
            <el-button
              v-if="row.linkedWorkOrderNo"
              size="small"
              link
              type="warning"
              @click="goWorkOrder(row)"
            >
              工单
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }

.top-bar {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 14px;
  margin-bottom: 14px;
}

.alarm-summary {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
  display: flex;
  gap: 12px;
}

.as-item { flex: 1; text-align: center; padding: 8px; border-radius: 6px; background: #f8fafc; }
.as-item.danger { background: #fef2f2; }
.as-item.high { background: #fff7ed; }
.as-num { font-size: 22px; font-weight: 700; color: #303133; }
.as-lbl { font-size: 12px; color: #909399; margin-top: 4px; }

.algo-stats {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}

.algo-item { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.algo-name { width: 100px; font-size: 12px; color: #606266; }
.algo-bar-wrap { flex: 1; height: 6px; background: #f1f5f9; border-radius: 3px; overflow: hidden; }
.algo-bar { height: 100%; background: #0ea5e9; border-radius: 3px; }
.algo-count { width: 24px; font-size: 12px; color: #909399; text-align: right; }

.table-card {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}

.table-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.table-title { font-size: 15px; font-weight: 600; color: #303133; }
.filters { display: flex; gap: 8px; }
.link-ship { color: #0ea5e9; font-size: 12px; }
.wo-paused { color: #f59e0b; font-size: 11px; font-weight: 600; }
.muted { color: #c0c4cc; font-size: 12px; }
</style>

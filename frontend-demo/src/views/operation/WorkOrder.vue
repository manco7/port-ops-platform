<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { demoWorkOrders, demoAlarms, workOrderPath, type DemoWorkOrder } from '@/demo/store'

const router = useRouter()
const route = useRoute()

const typeMap: Record<string, string> = {
  LOADING: '装船',
  UNLOADING: '卸船',
  YARD_IN: '入堆场',
  YARD_OUT: '出堆场',
  TRANSFER: '转堆',
}

const statusMap: Record<string, { label: string; type: 'success' | 'warning' | 'info' | 'danger' | 'primary' }> = {
  CREATED: { label: '待指派', type: 'info' },
  ASSIGNED: { label: '已指派', type: 'primary' },
  READY: { label: '就绪', type: 'primary' },
  IN_PROGRESS: { label: '作业中', type: 'warning' },
  PAUSED: { label: '已暂停', type: 'warning' },
  COMPLETED: { label: '已完成', type: 'success' },
  CANCELLED: { label: '已取消', type: 'danger' },
}

const filterStatus = ref('')
const filterType = ref('')
const queryShip = ref('')
const queryNo = ref('')
const highlightNo = ref('')

function syncQueryFromRoute() {
  queryShip.value = route.query.ship ? decodeURIComponent(String(route.query.ship)) : ''
  queryNo.value = route.query.no ? String(route.query.no) : ''
  highlightNo.value = queryNo.value
}

watch(() => route.query, syncQueryFromRoute, { immediate: true, deep: true })

const filtered = computed(() =>
  demoWorkOrders.value.filter(
    (w) =>
      (!filterStatus.value || w.status === filterStatus.value) &&
      (!filterType.value || w.type === filterType.value) &&
      (!queryShip.value || w.ship.includes(queryShip.value)) &&
      (!queryNo.value || w.no === queryNo.value),
  ),
)

const pipelineCounts = computed(() => ({
  todo: demoWorkOrders.value.filter((w) => ['CREATED', 'ASSIGNED', 'READY'].includes(w.status)).length,
  inProgress: demoWorkOrders.value.filter((w) => w.status === 'IN_PROGRESS').length,
  paused: demoWorkOrders.value.filter((w) => w.status === 'PAUSED').length,
  done: demoWorkOrders.value.filter((w) => w.status === 'COMPLETED').length,
}))

const safetyPauseNotes = computed(() =>
  demoAlarms.value
    .filter(a => a.linkedWorkOrderNo && a.pauseNote)
    .map(a => a.pauseNote as string),
)

function resumeWorkOrder(row: DemoWorkOrder) {
  row.status = 'IN_PROGRESS'
  ElMessage.success(`工单 ${row.no} 已恢复作业`)
}

function rowClassName({ row }: { row: DemoWorkOrder }) {
  return row.no === highlightNo.value ? 'row-highlight' : ''
}

function handleStart(row: DemoWorkOrder) {
  row.status = 'IN_PROGRESS'
  row.startAt = new Date().toLocaleString('zh-CN')
  ElMessage.success(`已开始作业：${row.no}`)
}

function handleComplete(row: DemoWorkOrder) {
  row.status = 'COMPLETED'
  row.actualTon = row.plannedTon
  row.endAt = new Date().toLocaleString('zh-CN')
  ElMessage.success(`已完成作业：${row.no}`)
}

function progressColor(row: DemoWorkOrder) {
  const pct = row.plannedTon > 0 ? row.actualTon / row.plannedTon : 0
  if (pct >= 0.9) return '#10b981'
  if (pct >= 0.5) return '#0ea5e9'
  return '#f59e0b'
}

function goMeasurement(row: DemoWorkOrder) {
  router.push(`/operation/measurement?workOrderNo=${encodeURIComponent(row.no)}`)
}
</script>

<template>
  <div class="page">
    <el-alert
      v-if="pipelineCounts.paused"
      type="warning"
      :closable="false"
      show-icon
      style="margin-bottom:12px"
    >
      <template #title>
        安全联动：{{ pipelineCounts.paused }} 个工单已暂停
        <span v-for="(note, i) in safetyPauseNotes" :key="i" style="margin-left:8px;font-size:12px">{{ note }}</span>
        <el-button link type="primary" size="small" style="margin-left:8px" @click="router.push('/video/alarms')">查看告警</el-button>
      </template>
    </el-alert>

    <el-alert
      v-if="queryShip || queryNo"
      type="info"
      :closable="true"
      show-icon
      style="margin-bottom:12px"
    >
      <template #title>
        已按条件筛选：{{ queryNo ? `工单 ${queryNo}` : '' }}{{ queryShip ? ` 船名 ${queryShip}` : '' }}
        <el-button link type="primary" size="small" @click="router.push('/operation/plan')">清除筛选</el-button>
      </template>
    </el-alert>

    <div class="pipeline-bar">
      <div class="pipeline-item" style="background: #eff6ff; border-color: #bfdbfe">
        <div class="pl-num" style="color: #2563eb">{{ pipelineCounts.todo }}</div>
        <div class="pl-lbl">待作业</div>
      </div>
      <div class="pipeline-arrow">→</div>
      <div class="pipeline-item" style="background: #fffbeb; border-color: #fde68a">
        <div class="pl-num" style="color: #d97706">{{ pipelineCounts.inProgress }}</div>
        <div class="pl-lbl">作业中</div>
      </div>
      <div v-if="pipelineCounts.paused" class="pipeline-item" style="background: #fef2f2; border-color: #fecaca">
        <div class="pl-num" style="color: #dc2626">{{ pipelineCounts.paused }}</div>
        <div class="pl-lbl">安全暂停</div>
      </div>
      <div class="pipeline-arrow">→</div>
      <div class="pipeline-item" style="background: #f0fdf4; border-color: #bbf7d0">
        <div class="pl-num" style="color: #16a34a">{{ pipelineCounts.done }}</div>
        <div class="pl-lbl">已完成</div>
      </div>
      <div style="flex: 1" />
      <el-button type="primary" size="small" plain>
        <el-icon><Plus /></el-icon>
        新建作业工单
      </el-button>
    </div>

    <div class="table-card">
      <div class="table-header">
        <span class="table-title">作业工单列表</span>
        <div class="filters">
          <el-select v-model="filterType" placeholder="全部类型" size="small" clearable style="width: 100px">
            <el-option v-for="(v, k) in typeMap" :key="k" :label="v" :value="k" />
          </el-select>
          <el-select v-model="filterStatus" placeholder="全部状态" size="small" clearable style="width: 110px">
            <el-option v-for="(v, k) in statusMap" :key="k" :label="v.label" :value="k" />
          </el-select>
        </div>
      </div>

      <el-table :data="filtered" stripe size="small" :row-class-name="rowClassName">
        <el-table-column prop="no" label="工单编号" width="160" />
        <el-table-column prop="orderNo" label="业务单号" width="130" />
        <el-table-column prop="planNo" label="计划号" width="130" />
        <el-table-column label="类型" width="80">
          <template #default="{ row }">
            <el-tag type="primary" size="small" plain>{{ typeMap[row.type] }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="船/泊位" width="140">
          <template #default="{ row }">
            <span v-if="row.ship">{{ row.ship }} · {{ row.berth }}</span>
            <span v-else>{{ row.yard }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="cargoType" label="货种" width="80" />
        <el-table-column prop="team" label="班组" width="70" />
        <el-table-column label="计划/实际(吨)" width="160">
          <template #default="{ row }">
            <div>{{ row.actualTon.toLocaleString() }} / {{ row.plannedTon.toLocaleString() }}</div>
            <el-progress
              :percentage="row.plannedTon > 0 ? Math.round((row.actualTon / row.plannedTon) * 100) : 0"
              :stroke-width="5"
              :color="progressColor(row)"
              :show-text="false"
              style="margin-top: 3px"
            />
          </template>
        </el-table-column>
        <el-table-column prop="startAt" label="开始时间" width="130">
          <template #default="{ row }">{{ row.startAt || '---' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type" size="small">
              {{ statusMap[row.status]?.label }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="260">
          <template #default="{ row }">
            <el-button
              v-if="['ASSIGNED', 'READY'].includes(row.status)"
              type="primary" size="small"
              @click="handleStart(row)"
            >开始</el-button>
            <el-button
              v-if="row.status === 'IN_PROGRESS'"
              type="success" size="small"
              @click="handleComplete(row)"
            >完成</el-button>
            <el-button
              v-if="row.status === 'PAUSED'"
              type="warning" size="small"
              @click="resumeWorkOrder(row)"
            >恢复</el-button>
            <el-button
              v-if="row.ship"
              size="small" plain
              @click="router.push('/dispatch/ship')"
            >查看船舶</el-button>
            <el-button
              v-if="['IN_PROGRESS','COMPLETED'].includes(row.status)"
              size="small" plain
              @click="goMeasurement(row)"
            >去计量 →</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.pipeline-bar {
  background: #fff;
  border-radius: 8px;
  padding: 16px 20px;
  margin-bottom: 14px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
  display: flex;
  align-items: center;
  gap: 10px;
}
.pipeline-item { border: 1px solid; border-radius: 8px; padding: 10px 24px; text-align: center; }
.pl-num { font-size: 26px; font-weight: 700; line-height: 1; }
.pl-lbl { font-size: 12px; color: #606266; margin-top: 3px; }
.pipeline-arrow { font-size: 20px; color: #c0c4cc; }
.table-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.table-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.table-title { font-size: 15px; font-weight: 600; color: #303133; }
.filters { display: flex; gap: 8px; }
:deep(.row-highlight) { background: #f0f9ff !important; }
</style>

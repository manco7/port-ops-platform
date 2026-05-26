<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  demoVehicleAppointments,
  callNextVehicle,
  dispatchVehicleStats,
  dispatchMatchPath,
  dispatchPlanPath,
} from '@/demo/dispatchStore'

const router = useRouter()

const statusMap: Record<string, { label: string; type: 'success' | 'warning' | 'info' | 'danger' | 'primary' }> = {
  CREATED: { label: '已预约', type: 'info' },
  QUEUED: { label: '排队中', type: 'warning' },
  CALLED: { label: '已叫号', type: 'primary' },
  ENTERED: { label: '已入港', type: 'success' },
  WEIGHED_IN: { label: '已入场称重', type: 'success' },
  WORKING: { label: '作业中', type: 'primary' },
  WEIGHED_OUT: { label: '已出场称重', type: 'warning' },
  EXITED: { label: '已出港', type: 'info' },
  CANCELLED: { label: '已取消', type: 'danger' },
}

const gateStatus = ref([
  { name: '1号入闸', status: 'open', lastPlate: '粤B D3456', lastTime: '10:28' },
  { name: '2号入闸', status: 'open', lastPlate: '粤B C9012', lastTime: '09:55' },
  { name: '3号入闸', status: 'closed', lastPlate: '---', lastTime: '---' },
  { name: '1号出闸', status: 'open', lastPlate: '粤B A1234', lastTime: '11:10' },
  { name: '2号出闸', status: 'maintenance', lastPlate: '---', lastTime: '---' },
])

const weighbridgeStatus = ref([
  { name: '1号地磅', status: 'idle', lastWeight: '---', lastPlate: '---' },
  { name: '2号地磅', status: 'working', lastWeight: '32.46吨', lastPlate: '粤B C9012' },
  { name: '3号地磅', status: 'working', lastWeight: '28.75吨', lastPlate: '粤B B5678' },
  { name: '4号地磅', status: 'maintenance', lastWeight: '---', lastPlate: '---' },
])

const filterStatus = ref('')
const filterPlate = ref('')

const filteredList = computed(() =>
  demoVehicleAppointments.value.filter((a) => {
    const matchStatus = !filterStatus.value || a.status === filterStatus.value
    const matchPlate = !filterPlate.value || a.plateNo.includes(filterPlate.value)
    return matchStatus && matchPlate
  }),
)

const stats = computed(() => ({
  total: demoVehicleAppointments.value.length,
  queued: demoVehicleAppointments.value.filter(a => a.status === 'QUEUED').length,
  entered: demoVehicleAppointments.value.filter(a => ['ENTERED', 'WEIGHED_IN', 'WORKING'].includes(a.status)).length,
  working: demoVehicleAppointments.value.filter(a => a.status === 'WORKING').length,
  exited: demoVehicleAppointments.value.filter(a => a.status === 'EXITED').length,
}))

function handleCallNext() {
  const appt = callNextVehicle()
  if (appt) {
    ElMessage.success(`已叫号：${appt.queueNo} ${appt.plateNo}${appt.ship ? ` → ${appt.ship}` : ''}`)
  } else {
    ElMessage.info('暂无排队车辆（请先在车船匹配中分配车辆）')
  }
}

function getGateColor(status: string) {
  return status === 'open' ? '#10b981' : status === 'maintenance' ? '#f59e0b' : '#6b7280'
}
</script>

<template>
  <div class="page">
    <el-alert type="info" :closable="false" show-icon style="margin-bottom:12px">
      <template #title>
        与车船匹配同源：匹配成功的车辆自动进入本队列
        <el-button link type="primary" size="small" @click="router.push('/dispatch/vehicle-ship-match')">车船匹配</el-button>
        <el-button link type="primary" size="small" @click="router.push('/dispatch/plan?tab=vehicles')">调度计划</el-button>
        车辆池：可用 {{ dispatchVehicleStats.available }} / 排队 {{ dispatchVehicleStats.queued }}
      </template>
    </el-alert>

    <div class="stats-bar">
      <div v-for="s in [
        { label: '今日预约', value: stats.total, color: '#6366f1', icon: 'Calendar' },
        { label: '排队中', value: stats.queued, color: '#f59e0b', icon: 'Timer' },
        { label: '已入港', value: stats.entered, color: '#10b981', icon: 'Check' },
        { label: '作业中', value: stats.working, color: '#0ea5e9', icon: 'Loading' },
        { label: '已出港', value: stats.exited, color: '#94a3b8', icon: 'CircleCheck' },
      ]" :key="s.label" class="stat-card">
        <div class="stat-icon-wrap" :style="{ background: s.color + '18' }">
          <el-icon :color="s.color" :size="22"><component :is="s.icon" /></el-icon>
        </div>
        <div>
          <div class="stat-num" :style="{ color: s.color }">{{ s.value }}</div>
          <div class="stat-lbl">{{ s.label }}</div>
        </div>
      </div>

      <el-button type="primary" @click="handleCallNext" style="margin-left: auto">
        <el-icon><BellFilled /></el-icon>
        叫号
      </el-button>
    </div>

    <div class="dispatch-body">
      <div class="left-panel">
        <div class="panel-header">
          <span class="panel-title">预约进港记录</span>
          <div class="filters">
            <el-input
              v-model="filterPlate"
              placeholder="搜索车牌"
              size="small"
              clearable
              prefix-icon="Search"
              style="width: 140px"
            />
            <el-select
              v-model="filterStatus"
              placeholder="全部状态"
              size="small"
              clearable
              style="width: 120px"
            >
              <el-option
                v-for="(v, k) in statusMap"
                :key="k"
                :label="v.label"
                :value="k"
              />
            </el-select>
          </div>
        </div>

        <el-table :data="filteredList" stripe size="small" height="480">
          <el-table-column prop="queueNo" label="队列号" width="90" />
          <el-table-column prop="plateNo" label="车牌号" width="110" />
          <el-table-column prop="driver" label="司机" width="70" />
          <el-table-column prop="customer" label="客户" width="100" />
          <el-table-column prop="ship" label="关联船舶" width="90">
            <template #default="{ row }">{{ row.ship || '—' }}</template>
          </el-table-column>
          <el-table-column prop="cargoType" label="货种" width="80" />
          <el-table-column label="状态" width="96">
            <template #default="{ row }">
              <el-tag :type="statusMap[row.status]?.type" size="small">
                {{ statusMap[row.status]?.label }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="调度穿透" width="140">
            <template #default="{ row }">
              <el-button
                v-if="row.planId"
                size="small"
                link
                type="primary"
                @click="router.push(dispatchPlanPath(row.planId, 'vehicles'))"
              >
                计划
              </el-button>
              <el-button
                v-if="row.ship"
                size="small"
                link
                @click="router.push(dispatchMatchPath(row.planId, row.ship))"
              >
                匹配
              </el-button>
            </template>
          </el-table-column>
          <el-table-column prop="plannedAt" label="预约时间" width="120" />
        </el-table>
      </div>

      <div class="right-panel">
        <div class="panel-header">
          <span class="panel-title">道闸状态</span>
        </div>
        <div class="gate-grid">
          <div v-for="g in gateStatus" :key="g.name" class="gate-card">
            <div class="gate-name">{{ g.name }}</div>
            <div class="gate-status-indicator" :style="{ background: getGateColor(g.status) }">
              {{ g.status === 'open' ? '开' : g.status === 'maintenance' ? '维护' : '关' }}
            </div>
            <div v-if="g.lastPlate !== '---'" class="gate-last-plate">
              <el-icon size="11"><Van /></el-icon>
              {{ g.lastPlate }}
              <span class="gate-time">{{ g.lastTime }}</span>
            </div>
          </div>
        </div>

        <div class="panel-header" style="margin-top: 16px">
          <span class="panel-title">地磅状态</span>
        </div>
        <div class="weigh-list">
          <div v-for="w in weighbridgeStatus" :key="w.name" class="weigh-card">
            <div class="weigh-left">
              <div class="weigh-status-dot" :style="{
                background: w.status === 'working' ? '#10b981' : w.status === 'maintenance' ? '#f59e0b' : '#94a3b8'
              }" />
              <span class="weigh-name">{{ w.name }}</span>
              <el-tag :type="w.status === 'working' ? 'success' : w.status === 'maintenance' ? 'warning' : 'info'" size="small">
                {{ w.status === 'working' ? '工作中' : w.status === 'maintenance' ? '维护' : '空闲' }}
              </el-tag>
            </div>
            <div v-if="w.status === 'working'" class="weigh-data">
              <span>{{ w.lastPlate }}</span>
              <span class="weigh-weight">{{ w.lastWeight }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.stats-bar {
  display: flex; align-items: center; gap: 12px; margin-bottom: 14px;
  background: #fff; border-radius: 8px; padding: 14px 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}
.stat-card { display: flex; align-items: center; gap: 10px; }
.stat-icon-wrap { width: 40px; height: 40px; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
.stat-num { font-size: 20px; font-weight: 700; }
.stat-lbl { font-size: 12px; color: #909399; }
.dispatch-body { display: grid; grid-template-columns: 1fr 320px; gap: 14px; }
.left-panel, .right-panel {
  background: #fff; border-radius: 8px; padding: 14px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}
.panel-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.panel-title { font-weight: 600; font-size: 14px; }
.filters { display: flex; gap: 8px; }
.gate-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.gate-card { background: #f8fafc; border-radius: 6px; padding: 10px; }
.gate-name { font-size: 12px; color: #64748b; margin-bottom: 6px; }
.gate-status-indicator { display: inline-block; padding: 2px 10px; border-radius: 4px; color: #fff; font-size: 12px; font-weight: 600; }
.gate-last-plate { font-size: 11px; color: #475569; margin-top: 6px; display: flex; align-items: center; gap: 4px; }
.gate-time { color: #94a3b8; }
.weigh-list { display: flex; flex-direction: column; gap: 8px; }
.weigh-card { display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; background: #f8fafc; border-radius: 6px; }
.weigh-left { display: flex; align-items: center; gap: 8px; }
.weigh-status-dot { width: 8px; height: 8px; border-radius: 50%; }
.weigh-name { font-size: 13px; font-weight: 500; }
.weigh-data { font-size: 12px; color: #475569; display: flex; gap: 8px; }
.weigh-weight { font-weight: 600; color: #0ea5e9; }
</style>

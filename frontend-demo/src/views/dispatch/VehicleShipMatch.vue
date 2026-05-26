<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { pickCfg } from '@/utils/configLookup'
import {
  demoShipVehicleNeeds,
  demoVehiclePool,
  demoMatchRecords,
  quickMatchVehicles,
  manualMatchVehicles,
  rebuildShipVehicleNeeds,
  dispatchPlanPath,
  getDispatchPlanById,
  dispatchVehicleStats,
  type UrgencyLevel,
  type ShiftMatchStatus,
} from '@/demo/dispatchStore'

const route = useRoute()
const router = useRouter()

const selectedNeedId = ref('')
const selectedVehicles = ref<string[]>([])

const urgencyConfig: Record<UrgencyLevel, { label: string; color: string; bg: string }> = {
  HIGH: { label: '紧急', color: '#ef4444', bg: '#fee2e2' },
  NORMAL: { label: '正常', color: '#0ea5e9', bg: '#e0f2fe' },
  LOW: { label: '不紧急', color: '#94a3b8', bg: '#f1f5f9' },
}

const planStatusConfig: Record<ShiftMatchStatus, { label: string; color: string }> = {
  MATCHED: { label: '已匹配', color: '#10b981' },
  PARTIAL: { label: '部分匹配', color: '#f59e0b' },
  UNMATCHED: { label: '未匹配', color: '#ef4444' },
}

function urgencyStyle(level: string) {
  return pickCfg(urgencyConfig, level) ?? urgencyConfig.NORMAL
}

function planStatusStyle(status: string) {
  return pickCfg(planStatusConfig, status) ?? planStatusConfig.UNMATCHED
}

const currentNeed = computed(() =>
  demoShipVehicleNeeds.value.find(n => n.id === selectedNeedId.value),
)

function matchRate(need: { needVehicles: number; assignedVehicles: number }) {
  return need.needVehicles > 0 ? Math.round((need.assignedVehicles / need.needVehicles) * 100) : 0
}

function focusFromQuery() {
  const ship = route.query.ship as string | undefined
  const planId = route.query.planId as string | undefined
  if (planId) {
    const byPlan = demoShipVehicleNeeds.value.find(n => n.planId === planId)
    if (byPlan) {
      selectedNeedId.value = byPlan.id
      return
    }
  }
  if (ship) {
    const byShip = demoShipVehicleNeeds.value.find(n => n.ship === ship)
    if (byShip) selectedNeedId.value = byShip.id
  }
}

watch(() => [route.query.ship, route.query.planId], focusFromQuery)
watch(demoShipVehicleNeeds, () => {
  if (!selectedNeedId.value && demoShipVehicleNeeds.value.length) {
    selectedNeedId.value = demoShipVehicleNeeds.value[0].id
  }
  focusFromQuery()
})

onMounted(() => {
  rebuildShipVehicleNeeds()
  if (demoShipVehicleNeeds.value.length) {
    selectedNeedId.value = demoShipVehicleNeeds.value[0].id
  }
  focusFromQuery()
})

function handleQuickMatch() {
  const n = currentNeed.value
  if (!n) return
  const cnt = quickMatchVehicles(n.id)
  if (cnt === 0) {
    ElMessage.warning('暂无可用车辆，请检查车辆池或调度计划')
    return
  }
  ElMessage.success(`已为 ${n.ship} 智能匹配 ${cnt} 辆车，已同步调度计划与进港预约`)
  selectedVehicles.value = []
}

function handleManualDispatch() {
  if (!selectedVehicles.value.length) {
    ElMessage.warning('请先选择要调度的车辆')
    return
  }
  const n = currentNeed.value
  if (!n) return
  const cnt = manualMatchVehicles(n.id, selectedVehicles.value)
  if (cnt === 0) {
    ElMessage.warning('所选车辆不可用')
    return
  }
  ElMessage.success(`已手动调度 ${cnt} 辆车至 ${n.ship}，已写入匹配记录`)
  selectedVehicles.value = []
}

function goPlan() {
  const n = currentNeed.value
  if (!n) return
  router.push(dispatchPlanPath(n.planId, 'vehicles'))
}
</script>

<template>
  <div class="page">
    <el-alert type="info" :closable="false" show-icon class="chain-banner">
      <template #title>
        调度闭环：调度计划 → 车船匹配 → 车辆池/进港预约 → 作业工单
        <el-button link type="primary" size="small" @click="router.push('/dispatch/plan')">调度计划</el-button>
        <el-button link type="primary" size="small" @click="router.push('/dispatch/vehicle')">进港调度</el-button>
        <el-button
          v-if="currentNeed"
          link
          type="primary"
          size="small"
          @click="router.push(`/dispatch/vehicle-map?planId=${currentNeed.planId}&ship=${encodeURIComponent(currentNeed.ship)}`)"
        >
          实况地图
        </el-button>
      </template>
    </el-alert>

    <div class="stats-row">
      <span>可用 <b>{{ dispatchVehicleStats.available }}</b></span>
      <span>排队 <b>{{ dispatchVehicleStats.queued }}</b></span>
      <span>作业 <b>{{ dispatchVehicleStats.working }}</b></span>
      <span v-if="dispatchVehicleStats.unmatchedShips" class="warn">
        {{ dispatchVehicleStats.unmatchedShips }} 艘船待配车
      </span>
    </div>

    <div class="main-layout">
      <div class="ship-panel">
        <div class="panel-title">
          <span>船舶作业需求</span>
          <el-tag type="danger" size="small">
            {{ demoShipVehicleNeeds.filter(s => s.urgency === 'HIGH').length }} 条紧急
          </el-tag>
        </div>
        <div class="ship-list">
          <div
            v-for="s in demoShipVehicleNeeds"
            :key="s.id"
            class="ship-item"
            :class="{ selected: selectedNeedId === s.id }"
            @click="selectedNeedId = s.id"
          >
            <div class="si-top">
              <span class="si-ship">{{ s.ship }}</span>
              <span
                class="si-urgency"
                :style="{ background: urgencyStyle(s.urgency).bg, color: urgencyStyle(s.urgency).color }"
              >
                {{ urgencyStyle(s.urgency).label }}
              </span>
            </div>
            <div class="si-meta">{{ s.berth }} · {{ s.cargoType }} · {{ s.opType }}</div>
            <div class="si-plan-id">计划 {{ s.planId }}</div>
            <div class="si-vehicles">
              <div class="si-match-bar">
                <div
                  class="si-match-fill"
                  :style="{
                    width: matchRate(s) + '%',
                    background: matchRate(s) >= 100 ? '#10b981' : matchRate(s) >= 50 ? '#f59e0b' : '#ef4444',
                  }"
                />
              </div>
              <span class="si-counts">{{ s.assignedVehicles }} / {{ s.needVehicles }} 辆</span>
            </div>
            <div class="si-remain">剩余 {{ s.remainTon.toLocaleString() }} 吨</div>
          </div>
        </div>
      </div>

      <div class="match-panel">
        <div class="panel-title">车船匹配操作</div>
        <template v-if="currentNeed">
          <div class="match-target">
            <div class="mt-header">
              <span class="mt-ship">{{ currentNeed.ship }}</span>
              <span
                class="mt-urgency"
                :style="{ background: urgencyStyle(currentNeed.urgency).bg, color: urgencyStyle(currentNeed.urgency).color }"
              >
                {{ urgencyStyle(currentNeed.urgency).label }}
              </span>
            </div>
            <div class="mt-meta">
              {{ currentNeed.berth }} &nbsp;|&nbsp; {{ currentNeed.cargoType }} {{ currentNeed.opType }}
            </div>
            <div class="mt-plan">
              关联计划：
              <el-button link type="primary" size="small" @click="goPlan">{{ currentNeed.planId }}</el-button>
              <span v-if="getDispatchPlanById(currentNeed.planId)" class="plan-st">
                {{ getDispatchPlanById(currentNeed.planId)?.status }}
              </span>
            </div>

            <div class="mt-progress">
              <el-progress
                :percentage="matchRate(currentNeed)"
                :color="matchRate(currentNeed) >= 100 ? '#10b981' : '#f59e0b'"
                :stroke-width="14"
              />
              <div class="mt-prog-label">
                已调度 {{ currentNeed.assignedVehicles }} 辆 / 需要 {{ currentNeed.needVehicles }} 辆
              </div>
            </div>

            <div class="shift-plan">
              <div v-for="p in currentNeed.plan" :key="p.shift" class="sp-row">
                <span class="sp-shift">{{ p.shift }}</span>
                <span class="sp-need">需 {{ p.need }} 辆</span>
                <el-progress
                  :percentage="p.need ? Math.round((p.assigned / p.need) * 100) : 0"
                  :stroke-width="8"
                  :show-text="false"
                  style="flex: 1"
                />
                <span class="sp-status" :style="{ color: planStatusStyle(p.status).color }">
                  {{ planStatusStyle(p.status).label }}
                </span>
              </div>
            </div>
          </div>

          <div class="match-actions">
            <el-button type="primary" style="width: 100%" @click="handleQuickMatch">
              <el-icon><MagicStick /></el-icon>
              智能快速匹配
            </el-button>
            <div class="divider-text">或手动选择车辆后调度</div>
            <el-button
              type="success"
              style="width: 100%"
              :disabled="!selectedVehicles.length"
              @click="handleManualDispatch"
            >
              <el-icon><Sort /></el-icon>
              手动调度 (已选 {{ selectedVehicles.length }} 辆)
            </el-button>
          </div>
        </template>
      </div>

      <div class="vehicle-panel">
        <div class="panel-title">
          <span>可用车辆池</span>
          <el-tag size="small">
            {{ demoVehiclePool.filter(v => v.status === 'AVAILABLE').length }} 辆可用
          </el-tag>
        </div>
        <div class="vehicle-list">
          <div
            v-for="v in demoVehiclePool"
            :key="v.id"
            class="vehicle-item"
            :class="{ selected: selectedVehicles.includes(v.id), busy: v.status === 'WORKING' }"
            @click="v.status === 'AVAILABLE' && (selectedVehicles.includes(v.id) ? selectedVehicles.splice(selectedVehicles.indexOf(v.id), 1) : selectedVehicles.push(v.id))"
          >
            <div class="vi-top">
              <span class="vi-plate">{{ v.plateNo }}</span>
              <el-tag
                :type="v.status === 'AVAILABLE' ? 'success' : v.status === 'QUEUED' ? 'primary' : 'info'"
                size="small"
              >
                {{ v.status === 'AVAILABLE' ? '可用' : v.status === 'QUEUED' ? '排队中' : '作业中' }}
              </el-tag>
            </div>
            <div class="vi-meta">{{ v.cargoType }} · {{ v.capacity }}吨</div>
            <div v-if="v.assignedShip" class="vi-assign">→ {{ v.assignedShip }}</div>
            <div class="vi-driver">{{ v.driver }} · {{ v.location }}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="match-records">
      <div class="panel-title" style="margin-bottom: 10px">当前匹配记录（同步进港调度）</div>
      <el-table :data="demoMatchRecords" stripe size="small">
        <el-table-column prop="ship" label="船名" width="100" />
        <el-table-column prop="planId" label="计划编号" width="140" />
        <el-table-column prop="berth" label="泊位" width="90" />
        <el-table-column prop="cargoType" label="货种" width="80" />
        <el-table-column prop="shift" label="班次" width="100" />
        <el-table-column prop="vehicleCount" label="调度车辆" width="90" />
        <el-table-column prop="matchedAt" label="匹配时间" width="90" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status === 'WORKING' ? 'success' : 'primary'" size="small">
              {{ row.status === 'WORKING' ? '作业中' : '待入港' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="router.push(dispatchPlanPath(row.planId, 'vehicles'))">
              计划
            </el-button>
            <el-button size="small" link @click="router.push('/dispatch/vehicle')">进港</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; display: flex; flex-direction: column; gap: 12px; }
.chain-banner { margin-bottom: 0; }
.stats-row { display: flex; gap: 16px; font-size: 13px; color: #606266; padding: 0 4px; }
.stats-row b { color: #0ea5e9; }
.stats-row .warn { color: #f59e0b; font-weight: 600; }
.main-layout { display: grid; grid-template-columns: 260px 1fr 280px; gap: 14px; }

.ship-panel, .match-panel, .vehicle-panel, .match-records {
  background: #fff;
  border-radius: 8px;
  padding: 14px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}

.panel-title { display: flex; align-items: center; justify-content: space-between; font-weight: 600; font-size: 14px; margin-bottom: 10px; color: #303133; }

.ship-list, .vehicle-list { max-height: 420px; overflow-y: auto; }
.ship-item, .vehicle-item {
  padding: 10px; border-radius: 6px; border: 1px solid #ebeef5; margin-bottom: 8px; cursor: pointer;
  transition: all 0.15s;
}
.ship-item:hover, .vehicle-item:hover { border-color: #b3d8ff; }
.ship-item.selected, .vehicle-item.selected { border-color: #0ea5e9; background: #f0f9ff; }
.vehicle-item.busy { opacity: 0.65; cursor: not-allowed; }

.si-top { display: flex; justify-content: space-between; align-items: center; }
.si-ship { font-weight: 600; font-size: 14px; }
.si-urgency { font-size: 11px; padding: 2px 6px; border-radius: 4px; }
.si-meta, .si-plan-id { font-size: 12px; color: #909399; margin-top: 4px; }
.si-vehicles { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
.si-match-bar { flex: 1; height: 6px; background: #f1f5f9; border-radius: 3px; overflow: hidden; }
.si-match-fill { height: 100%; border-radius: 3px; }
.si-counts { font-size: 11px; color: #64748b; }
.si-remain { font-size: 11px; color: #94a3b8; margin-top: 4px; }

.mt-header { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.mt-ship { font-size: 18px; font-weight: 700; }
.mt-urgency { font-size: 12px; padding: 2px 8px; border-radius: 4px; }
.mt-meta { font-size: 13px; color: #606266; margin-bottom: 6px; }
.mt-plan { font-size: 12px; color: #909399; margin-bottom: 12px; }
.plan-st { margin-left: 6px; color: #0ea5e9; }
.mt-progress { margin-bottom: 14px; }
.mt-prog-label { font-size: 12px; color: #909399; margin-top: 4px; }
.shift-plan { background: #f8fafc; border-radius: 6px; padding: 10px; margin-bottom: 14px; }
.sp-row { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; font-size: 12px; }
.sp-shift { width: 88px; color: #64748b; }
.sp-need { width: 56px; }
.match-actions { display: flex; flex-direction: column; gap: 8px; }
.divider-text { text-align: center; font-size: 12px; color: #c0c4cc; }

.vi-top { display: flex; justify-content: space-between; }
.vi-plate { font-weight: 600; font-size: 13px; }
.vi-meta, .vi-driver, .vi-assign { font-size: 11px; color: #909399; margin-top: 3px; }
.vi-assign { color: #0ea5e9; }
</style>

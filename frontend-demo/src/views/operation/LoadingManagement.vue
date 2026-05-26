<script setup lang="ts">
import { ref } from 'vue'

const ships = ref([
  { id: '1', ship: '港运1001', berth: '1号泊位', cargoType: '煤炭', planTon: 28000, loadedTon: 19040, cranes: ['1号门机', '2号门机'], team: '甲班', startAt: '05-24 07:00', estEnd: '05-25 19:00', status: 'LOADING' },
  { id: '2', ship: '振远3301', berth: '6号泊位', cargoType: '集装箱', planTon: 62000, loadedTon: 52700, cranes: ['3号门机'], team: '丙班', startAt: '05-24 19:00', estEnd: '05-25 22:00', status: 'LOADING' },
  { id: '3', ship: '明州2201', berth: '待排', cargoType: '矿石', planTon: 45000, loadedTon: 0, cranes: [], team: '---', startAt: '---', estEnd: '05-26 10:00', status: 'PLANNED' },
])

const details = ref([
  { no: 'LD20260525001', ship: '港运1001', crane: '1号门机', shift: '早班', planTon: 7000, actualTon: 6840, startAt: '07:00', endAt: '15:00', status: 'DONE' },
  { no: 'LD20260525002', ship: '港运1001', crane: '2号门机', shift: '早班', planTon: 6500, actualTon: 6320, startAt: '07:00', endAt: '15:00', status: 'DONE' },
  { no: 'LD20260525003', ship: '港运1001', crane: '1号门机', shift: '中班', planTon: 7000, actualTon: 5880, startAt: '15:00', endAt: '---', status: 'IN_PROGRESS' },
  { no: 'LD20260525004', ship: '振远3301', crane: '3号门机', shift: '早班', planTon: 25000, actualTon: 21200, startAt: '19:00', endAt: '---', status: 'IN_PROGRESS' },
])

const statusColors: Record<string, string> = { LOADING: '#f59e0b', PLANNED: '#94a3b8', COMPLETED: '#10b981' }
const detailStatus: Record<string, { label: string; type: 'success' | 'warning' | 'info' }> = {
  DONE: { label: '已完成', type: 'success' },
  IN_PROGRESS: { label: '作业中', type: 'warning' },
  PLANNED: { label: '待作业', type: 'info' },
}
</script>

<template>
  <div class="page">
    <!-- 装船进度卡片 -->
    <div class="ship-cards">
      <div v-for="s in ships" :key="s.id" class="ship-card">
        <div class="sc-header">
          <span class="sc-ship">{{ s.ship }}</span>
          <el-tag :style="{ background: statusColors[s.status] + '22', color: statusColors[s.status], borderColor: 'transparent' }" size="small">
            {{ s.status === 'LOADING' ? '装船中' : s.status === 'PLANNED' ? '待作业' : '已完成' }}
          </el-tag>
        </div>
        <div class="sc-meta">
          <span>{{ s.berth }}</span>
          <el-divider direction="vertical" />
          <span>{{ s.cargoType }}</span>
          <el-divider direction="vertical" />
          <span>{{ s.team }}</span>
        </div>
        <div class="sc-progress-area">
          <div class="sc-prog-nums">
            <span class="sc-loaded">{{ s.loadedTon.toLocaleString() }}</span>
            <span class="sc-sep"> / {{ s.planTon.toLocaleString() }} 吨</span>
            <span class="sc-pct" :style="{ color: statusColors[s.status] }">
              {{ s.planTon > 0 ? Math.round((s.loadedTon / s.planTon) * 100) : 0 }}%
            </span>
          </div>
          <el-progress
            :percentage="s.planTon > 0 ? Math.round((s.loadedTon / s.planTon) * 100) : 0"
            :stroke-width="12"
            :color="statusColors[s.status]"
            :show-text="false"
          />
        </div>
        <div class="sc-cranes">
          <el-tag v-for="c in s.cranes" :key="c" type="info" size="small" style="margin-right: 4px">{{ c }}</el-tag>
          <span v-if="!s.cranes.length" style="font-size: 12px; color: #c0c4cc">暂未分配吊机</span>
        </div>
        <div class="sc-time">
          <el-icon size="11"><Timer /></el-icon>
          {{ s.startAt }} → {{ s.estEnd }}
        </div>
      </div>
    </div>

    <!-- 作业明细 -->
    <div class="table-card">
      <div class="table-header">
        <span class="table-title">装船作业明细</span>
        <el-button type="primary" size="small" plain>
          <el-icon><Plus /></el-icon>新建作业
        </el-button>
      </div>
      <el-table :data="details" stripe size="small">
        <el-table-column prop="no" label="作业编号" width="160" />
        <el-table-column prop="ship" label="船名" width="100" />
        <el-table-column prop="crane" label="使用吊机" width="100" />
        <el-table-column prop="shift" label="班次" width="70" />
        <el-table-column label="计划/实际吨" width="160">
          <template #default="{ row }">
            {{ row.actualTon.toLocaleString() }} / {{ row.planTon.toLocaleString() }}
            <el-progress :percentage="Math.round((row.actualTon / row.planTon) * 100)" :stroke-width="5" :show-text="false" />
          </template>
        </el-table-column>
        <el-table-column prop="startAt" label="开始" width="80" />
        <el-table-column label="结束" width="80">
          <template #default="{ row }">{{ row.endAt }}</template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="detailStatus[row.status].type" size="small">{{ detailStatus[row.status].label }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.ship-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 14px; }
.ship-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); border-top: 3px solid #0ea5e9; }
.sc-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.sc-ship { font-size: 16px; font-weight: 700; color: #303133; }
.sc-meta { font-size: 12px; color: #909399; margin-bottom: 10px; }
.sc-progress-area { margin-bottom: 10px; }
.sc-prog-nums { display: flex; align-items: baseline; gap: 4px; margin-bottom: 6px; }
.sc-loaded { font-size: 20px; font-weight: 700; color: #303133; }
.sc-sep { font-size: 12px; color: #909399; }
.sc-pct { font-size: 14px; font-weight: 700; margin-left: auto; }
.sc-cranes { margin-bottom: 8px; }
.sc-time { font-size: 11px; color: #909399; display: flex; align-items: center; gap: 4px; }
.table-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.table-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.table-title { font-size: 15px; font-weight: 600; color: #303133; }
</style>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const selectedYard = ref('Y-A')

const yards = [
  { code: 'Y-A', name: '煤炭堆场A', capacity: 80000, stock: 54400, type: '煤炭', status: 'NORMAL' },
  { code: 'Y-B', name: '矿石堆场B', capacity: 120000, stock: 98400, type: '铁矿石', status: 'NEAR_FULL' },
  { code: 'Y-C', name: '粮食仓库C', capacity: 30000, stock: 16500, type: '大豆', status: 'NORMAL' },
  { code: 'CY-1', name: '集装箱区1', capacity: 5000, stock: 3700, type: '集装箱', status: 'NORMAL' },
]

const stackPositions = ref([
  { code: 'Y-A-001', yard: 'Y-A', cargoType: '动力煤', capacity: 20000, stock: 14200, source: '港运1001', updatedAt: '05-25 10:00' },
  { code: 'Y-A-002', yard: 'Y-A', cargoType: '炼焦煤', capacity: 20000, stock: 18300, source: '兴港8801', updatedAt: '05-24 16:00' },
  { code: 'Y-A-003', yard: 'Y-A', cargoType: '动力煤', capacity: 20000, stock: 21900, source: '混堆', updatedAt: '05-25 08:30' },
  { code: 'Y-A-004', yard: 'Y-A', cargoType: '---', capacity: 20000, stock: 0, source: '---', updatedAt: '---' },
  { code: 'Y-B-001', yard: 'Y-B', cargoType: '铁矿石', capacity: 40000, stock: 38200, source: '海龙2003', updatedAt: '05-25 11:00' },
  { code: 'Y-B-002', yard: 'Y-B', cargoType: '铁矿石', capacity: 40000, stock: 36100, source: '混堆', updatedAt: '05-25 09:00' },
  { code: 'Y-B-003', yard: 'Y-B', cargoType: '锰矿石', capacity: 40000, stock: 24100, source: '振远3301', updatedAt: '05-24 20:00' },
])

const movements = ref([
  { no: 'IM202605250001', type: 'IN', fromPos: '---', toPos: 'Y-A-001', cargoType: '动力煤', ton: 3200, workOrder: 'WO20260525001', time: '10:00' },
  { no: 'IM202605250002', type: 'OUT', fromPos: 'Y-A-002', toPos: '---', cargoType: '炼焦煤', ton: 1500, workOrder: 'WO20260525005', time: '09:30' },
  { no: 'IM202605250003', type: 'TRANSFER', fromPos: 'Y-B-003', toPos: 'Y-B-001', cargoType: '铁矿石', ton: 800, workOrder: 'WO20260525006', time: '08:00' },
])

const filteredPositions = ref(stackPositions.value.filter(p => p.yard === selectedYard.value))

function selectYard(code: string) {
  selectedYard.value = code
  filteredPositions.value = stackPositions.value.filter(p => p.yard === code)
}

const currentYard = yards.find(y => y.code === selectedYard.value)

function stockRate(s: { capacity: number; stock: number }) {
  return s.capacity > 0 ? Math.round((s.stock / s.capacity) * 100) : 0
}

function stockColor(rate: number) {
  return rate >= 90 ? '#ef4444' : rate >= 70 ? '#f59e0b' : '#10b981'
}

const typeColors: Record<string, string> = { IN: '#10b981', OUT: '#ef4444', TRANSFER: '#f59e0b' }
const typeLabels: Record<string, string> = { IN: '入库', OUT: '出库', TRANSFER: '转堆' }

function handleTransfer() {
  ElMessage.success('转堆任务已创建')
}
</script>

<template>
  <div class="page">
    <!-- 堆场选择 -->
    <div class="yard-tabs">
      <div
        v-for="y in yards"
        :key="y.code"
        class="yard-tab"
        :class="{ active: selectedYard === y.code }"
        @click="selectYard(y.code)"
      >
        <div class="yt-name">{{ y.name }}</div>
        <div class="yt-stock">
          <span :style="{ color: stockColor(stockRate(y)) }">
            {{ (y.stock / 10000).toFixed(1) }}万
          </span>
          <span class="yt-cap"> / {{ (y.capacity / 10000).toFixed(0) }}万吨</span>
        </div>
        <el-progress
          :percentage="stockRate(y)"
          :stroke-width="5"
          :color="stockColor(stockRate(y))"
          :show-text="false"
        />
        <el-tag :type="y.status === 'NEAR_FULL' ? 'danger' : 'success'" size="small" style="margin-top: 4px">
          {{ y.status === 'NEAR_FULL' ? '接近满仓' : '正常' }}
        </el-tag>
      </div>
    </div>

    <div class="main-area">
      <!-- 堆位列表 -->
      <div class="left-panel">
        <div class="panel-header">
          <span class="panel-title">堆位详情</span>
          <el-button type="warning" size="small" @click="handleTransfer">
            <el-icon><Sort /></el-icon>发起转堆
          </el-button>
        </div>
        <div class="stack-grid">
          <div v-for="sp in filteredPositions" :key="sp.code" class="stack-card">
            <div class="sp-header">
              <span class="sp-code">{{ sp.code }}</span>
              <el-tag v-if="sp.stock > 0" type="primary" size="small">{{ sp.cargoType }}</el-tag>
              <el-tag v-else type="info" size="small">空</el-tag>
            </div>
            <div class="sp-bar">
              <el-progress
                :percentage="stockRate(sp)"
                :color="stockColor(stockRate(sp))"
                :stroke-width="10"
              />
            </div>
            <div class="sp-data">
              <span>{{ sp.stock.toLocaleString() }}吨</span>
              <span class="sp-src">{{ sp.source }}</span>
            </div>
            <div v-if="sp.updatedAt !== '---'" class="sp-time">{{ sp.updatedAt }}</div>
          </div>
        </div>
      </div>

      <!-- 库存流水 -->
      <div class="right-panel">
        <div class="panel-header">
          <span class="panel-title">出入库流水</span>
        </div>
        <el-table :data="movements" stripe size="small">
          <el-table-column prop="no" label="单号" width="170" />
          <el-table-column label="类型" width="70">
            <template #default="{ row }">
              <el-tag :style="{ background: typeColors[row.type] + '22', color: typeColors[row.type], borderColor: 'transparent' }" size="small">
                {{ typeLabels[row.type] }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="来源/目标" width="160">
            <template #default="{ row }">
              <span>{{ row.fromPos }}</span>
              <el-icon size="10"><ArrowRight /></el-icon>
              <span>{{ row.toPos }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="cargoType" label="货种" width="80" />
          <el-table-column label="数量" width="80">
            <template #default="{ row }">{{ row.ton.toLocaleString() }}吨</template>
          </el-table-column>
          <el-table-column prop="time" label="时间" width="70" />
        </el-table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.yard-tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 14px; }
.yard-tab { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); cursor: pointer; border: 2px solid transparent; transition: border-color 0.2s; }
.yard-tab.active { border-color: #0ea5e9; }
.yard-tab:hover { border-color: #bae6fd; }
.yt-name { font-size: 14px; font-weight: 600; color: #303133; margin-bottom: 4px; }
.yt-stock { font-size: 13px; margin-bottom: 6px; }
.yt-cap { color: #909399; }
.main-area { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.left-panel, .right-panel { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.panel-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.panel-title { font-size: 15px; font-weight: 600; color: #303133; }
.stack-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.stack-card { border: 1px solid #ebeef5; border-radius: 8px; padding: 10px; }
.sp-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.sp-code { font-size: 13px; font-weight: 600; color: #303133; }
.sp-bar { margin-bottom: 4px; }
.sp-data { display: flex; justify-content: space-between; font-size: 12px; color: #606266; }
.sp-src { color: #909399; }
.sp-time { font-size: 11px; color: #c0c4cc; margin-top: 2px; }
</style>

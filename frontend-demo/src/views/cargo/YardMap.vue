<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import CargoBizLinks from '@/components/CargoBizLinks.vue'

const router = useRouter()

// 堆场配置
const BAYS = 14    // 列 (Bay)
const ROWS = 6     // 行 (Row A-F)
const TIERS = 5    // 层数 (最多)
const ROW_LABELS = ['A', 'B', 'C', 'D', 'E', 'F']

const selectedBay = ref<number | null>(null)
const selectedRow = ref<string | null>(null)
const selectedCell = ref<string | null>(null)
const detailVisible = ref(false)
const filterStatus = ref('ALL')
const filterType = ref('ALL')

// 生成堆场数据
function genSlot(bay: number, row: string) {
  const rand = Math.random()
  if (rand < 0.25) return null // 空位
  const types = ['20GP', '40GP', '40HQ', '20RF', '40RF']
  const customers = ['华贸进出口', '南华货运', '海丰贸易', '东方集运', '绿航物流']
  const type = types[Math.floor(Math.random() * types.length)]
  const isReefer = type.includes('RF')
  return {
    id: `${String(bay).padStart(2, '0')}-${row}-${Math.floor(Math.random() * 3) + 1}`,
    bay, row,
    type,
    containerNo: `${['TGHU', 'MSCU', 'CSAV', 'OOLU', 'APLU'][Math.floor(Math.random() * 5)]}${Math.floor(Math.random() * 900000 + 100000)}-${Math.floor(Math.random() * 9)}`,
    customer: customers[Math.floor(Math.random() * customers.length)],
    tiers: Math.floor(Math.random() * 4) + 1,
    isReefer,
    reeferTemp: isReefer ? (type === '20RF' ? -18 : 4) : null,
    inDate: '2024-05-' + String(Math.floor(Math.random() * 10) + 12).padStart(2, '0'),
    status: rand > 0.9 ? 'HOLD' : 'NORMAL',
    weight: Math.floor(Math.random() * 20 + 5),
  }
}

const yardData = ref<Record<string, ReturnType<typeof genSlot>>>(
  Object.fromEntries(
    Array.from({ length: BAYS }, (_, b) =>
      ROW_LABELS.map(r => [`${b + 1}-${r}`, genSlot(b + 1, r)])
    ).flat()
  )
)

const yardStats = computed(() => {
  const all = Object.values(yardData.value)
  const occupied = all.filter(s => s !== null)
  return {
    total: all.length,
    occupied: occupied.length,
    free: all.length - occupied.length,
    occupancyRate: Math.round(occupied.length / all.length * 100),
    reefer: occupied.filter(s => s?.isReefer).length,
    hold: occupied.filter(s => s?.status === 'HOLD').length,
    types: {
      '20GP': occupied.filter(s => s?.type === '20GP').length,
      '40GP': occupied.filter(s => s?.type === '40GP').length,
      '40HQ': occupied.filter(s => s?.type === '40HQ').length,
      'RF类': occupied.filter(s => s?.isReefer).length,
    },
  }
})

const selectedSlotData = computed(() => {
  if (!selectedCell.value) return null
  return yardData.value[selectedCell.value]
})

function getSlotColor(slot: ReturnType<typeof genSlot>) {
  if (!slot) return '#1e293b'
  if (slot.status === 'HOLD') return '#7c3aed'
  if (slot.isReefer) return '#0891b2'
  if (slot.type.startsWith('40')) return '#0ea5e9'
  return '#1d4ed8'
}

function getSlotBorderColor(slot: ReturnType<typeof genSlot>) {
  if (!slot) return '#334155'
  if (slot.status === 'HOLD') return '#a78bfa'
  if (slot.isReefer) return '#22d3ee'
  return 'transparent'
}

function getSlotOpacity(slot: ReturnType<typeof genSlot>) {
  if (!slot) return 0.3
  return 0.8 + (slot.tiers / TIERS) * 0.2
}

function getHeightStyle(slot: ReturnType<typeof genSlot>) {
  if (!slot) return {}
  const h = 8 + slot.tiers * 4
  return { boxShadow: `0 -${h}px 0 -2px ${getSlotColor(slot)}66, 0 -${h * 2}px 0 -4px ${getSlotColor(slot)}33` }
}

function handleCellClick(key: string) {
  selectedCell.value = key
  if (yardData.value[key]) detailVisible.value = true
}

function handleRelease() {
  if (!selectedCell.value || !yardData.value[selectedCell.value]) return
  ElMessage.success(`${yardData.value[selectedCell.value]!.containerNo} 已标记出场`)
  detailVisible.value = false
}

const visibleSlots = computed(() => {
  if (filterStatus.value === 'ALL' && filterType.value === 'ALL') return yardData.value
  const result: typeof yardData.value = {}
  for (const [key, slot] of Object.entries(yardData.value)) {
    if (!slot) { result[key] = null; continue }
    const statusOk = filterStatus.value === 'ALL' || (filterStatus.value === 'OCCUPIED' && slot) || (filterStatus.value === 'REEFER' && slot.isReefer) || (filterStatus.value === 'HOLD' && slot.status === 'HOLD')
    const typeOk = filterType.value === 'ALL' || slot.type === filterType.value
    result[key] = statusOk && typeOk ? slot : null
  }
  return result
})
</script>

<template>
  <div class="yard-page">
    <CargoBizLinks biz-type="CONTAINER" title="集装箱堆场" />
    <el-button size="small" plain style="margin-bottom:10px" @click="router.push('/cargo/container')">集装箱业务 →</el-button>
    <!-- 统计栏 -->
    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-val" style="color:#0ea5e9">{{ yardStats.occupancyRate }}%</div>
        <div class="stat-lbl">堆场占用率</div>
        <el-progress :percentage="yardStats.occupancyRate" :stroke-width="5" :show-text="false"
          :color="yardStats.occupancyRate > 85 ? '#ef4444' : yardStats.occupancyRate > 70 ? '#f59e0b' : '#0ea5e9'" />
      </div>
      <div class="stat-card">
        <div class="stat-val" style="color:#10b981">{{ yardStats.free }}</div>
        <div class="stat-lbl">空闲箱位</div>
      </div>
      <div class="stat-card">
        <div class="stat-val" style="color:#374151">{{ yardStats.occupied }}</div>
        <div class="stat-lbl">占用箱位</div>
      </div>
      <div class="stat-card">
        <div class="stat-val" style="color:#0891b2">{{ yardStats.reefer }}</div>
        <div class="stat-lbl">冷藏箱</div>
      </div>
      <div class="stat-card">
        <div class="stat-val" style="color:#7c3aed">{{ yardStats.hold }}</div>
        <div class="stat-lbl">扣押箱</div>
      </div>
      <div class="stat-card type-card">
        <div class="type-grid">
          <div v-for="(v, k) in yardStats.types" :key="k" class="type-item">
            <span class="type-k">{{ k }}</span>
            <span class="type-v">{{ v }}</span>
          </div>
        </div>
        <div class="stat-lbl">箱型分布</div>
      </div>
    </div>

    <!-- 过滤 -->
    <div class="filter-bar">
      <el-radio-group v-model="filterStatus" size="small">
        <el-radio-button value="ALL">全部</el-radio-button>
        <el-radio-button value="OCCUPIED">有货</el-radio-button>
        <el-radio-button value="REEFER">冷藏</el-radio-button>
        <el-radio-button value="HOLD">扣押</el-radio-button>
      </el-radio-group>
      <el-select v-model="filterType" size="small" style="width: 120px; margin-left: 10px">
        <el-option value="ALL" label="所有箱型" />
        <el-option value="20GP" label="20GP" />
        <el-option value="40GP" label="40GP" />
        <el-option value="40HQ" label="40HQ" />
      </el-select>
      <div class="filter-legend">
        <span v-for="l in [{ color: '#1d4ed8', label: '20GP' }, { color: '#0ea5e9', label: '40GP/HQ' }, { color: '#0891b2', label: '冷藏箱' }, { color: '#7c3aed', label: '扣押' }, { color: '#1e293b', border: '#334155', label: '空位' }]" :key="l.label" class="fl-item">
          <span class="fl-box" :style="{ background: l.color, borderColor: l.border || l.color }" />{{ l.label }}
        </span>
      </div>
    </div>

    <!-- 堆场地图 -->
    <div class="yard-map-area">
      <!-- Bay 编号 -->
      <div class="bay-header">
        <div class="row-label-spacer" />
        <div v-for="bay in BAYS" :key="bay" class="bay-num" :class="{ active: selectedBay === bay }">{{ String(bay).padStart(2, '0') }}</div>
      </div>

      <!-- 每行 (Row) -->
      <div v-for="row in ROW_LABELS" :key="row" class="yard-row">
        <div class="row-label" :class="{ active: selectedRow === row }">{{ row }}</div>
        <div
          v-for="bay in BAYS"
          :key="bay"
          class="yard-cell"
          :class="{ empty: !visibleSlots[`${bay}-${row}`], selected: selectedCell === `${bay}-${row}` }"
          :style="{
            background: getSlotColor(visibleSlots[`${bay}-${row}`]),
            borderColor: getSlotBorderColor(visibleSlots[`${bay}-${row}`]),
            opacity: getSlotOpacity(visibleSlots[`${bay}-${row}`]),
            ...getHeightStyle(visibleSlots[`${bay}-${row}`]),
          }"
          @click="handleCellClick(`${bay}-${row}`)"
          @mouseenter="() => { selectedBay = bay; selectedRow = row }"
          @mouseleave="() => { selectedBay = null; selectedRow = null }"
        >
          <span v-if="visibleSlots[`${bay}-${row}`]" class="cell-tier">{{ visibleSlots[`${bay}-${row}`]!.tiers }}T</span>
          <span v-if="visibleSlots[`${bay}-${row}`]?.isReefer" class="cell-reefer">❄</span>
          <span v-if="visibleSlots[`${bay}-${row}`]?.status === 'HOLD'" class="cell-hold">🔒</span>
        </div>
      </div>

      <!-- 方向标注 -->
      <div class="yard-compass">
        <div class="compass-sea">← 朝海侧（装卸方向）</div>
        <div class="compass-gate">陆侧（提箱方向）→</div>
      </div>
    </div>

    <!-- 箱位详情弹窗 -->
    <el-dialog v-model="detailVisible" title="箱位详情" width="380px" :append-to-body="true">
      <template v-if="selectedSlotData">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="箱号">{{ selectedSlotData.containerNo }}</el-descriptions-item>
          <el-descriptions-item label="箱型">{{ selectedSlotData.type }}</el-descriptions-item>
          <el-descriptions-item label="位置">Bay{{ String(selectedSlotData.bay).padStart(2,'0') }}-{{ selectedSlotData.row }}</el-descriptions-item>
          <el-descriptions-item label="层数">{{ selectedSlotData.tiers }} 层</el-descriptions-item>
          <el-descriptions-item label="货主">{{ selectedSlotData.customer }}</el-descriptions-item>
          <el-descriptions-item label="重量">{{ selectedSlotData.weight }} 吨</el-descriptions-item>
          <el-descriptions-item label="入场日期">{{ selectedSlotData.inDate }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="selectedSlotData.status === 'HOLD' ? 'danger' : 'success'" size="small">
              {{ selectedSlotData.status === 'HOLD' ? '扣押' : '正常' }}
            </el-tag>
          </el-descriptions-item>
          <template v-if="selectedSlotData.isReefer">
            <el-descriptions-item label="温度设定">{{ selectedSlotData.reeferTemp }}°C</el-descriptions-item>
          </template>
        </el-descriptions>
      </template>
      <template #footer>
        <el-button size="small" @click="detailVisible = false">关闭</el-button>
        <el-button size="small" type="warning">移箱</el-button>
        <el-button size="small" type="success" @click="handleRelease">标记出场</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.yard-page { padding: 2px; display: flex; flex-direction: column; gap: 12px; background: #0d1117; min-height: 100%; }

.stats-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; }
.stat-card { background: rgba(255,255,255,0.04); border-radius: 8px; padding: 12px; border: 1px solid rgba(255,255,255,0.08); }
.stat-val { font-size: 22px; font-weight: 700; margin-bottom: 4px; }
.stat-lbl { font-size: 11px; color: #64748b; }
.type-card { }
.type-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px; margin-bottom: 4px; }
.type-item { display: flex; justify-content: space-between; }
.type-k { font-size: 11px; color: #94a3b8; }
.type-v { font-size: 12px; font-weight: 600; color: #0ea5e9; }

.filter-bar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.filter-legend { display: flex; gap: 10px; margin-left: auto; }
.fl-item { display: flex; align-items: center; gap: 4px; font-size: 11px; color: #64748b; }
.fl-box { width: 12px; height: 12px; border-radius: 2px; border: 1.5px solid; }

.yard-map-area { background: rgba(255,255,255,0.02); border-radius: 10px; padding: 16px; border: 1px solid rgba(255,255,255,0.06); overflow-x: auto; }

.bay-header { display: flex; align-items: center; margin-bottom: 4px; }
.row-label-spacer { width: 28px; flex-shrink: 0; }
.bay-num { width: 48px; text-align: center; font-size: 10px; color: #475569; flex-shrink: 0; transition: color 0.2s; }
.bay-num.active { color: #0ea5e9; }

.yard-row { display: flex; align-items: center; margin-bottom: 6px; }
.row-label { width: 28px; font-size: 12px; font-weight: 700; color: #475569; flex-shrink: 0; transition: color 0.2s; }
.row-label.active { color: #0ea5e9; }

.yard-cell {
  width: 44px;
  height: 38px;
  border-radius: 4px;
  margin: 0 2px;
  cursor: pointer;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border: 1.5px solid transparent;
  transition: transform 0.15s, box-shadow 0.15s;
}

.yard-cell:hover:not(.empty) {
  transform: scale(1.1);
  z-index: 10;
}

.yard-cell.selected {
  transform: scale(1.12);
  box-shadow: 0 0 0 2px #fff, 0 0 12px rgba(255,255,255,0.4) !important;
  z-index: 20;
}

.yard-cell.empty {
  cursor: default;
}

.cell-tier {
  font-size: 9px;
  color: rgba(255,255,255,0.7);
  font-weight: 600;
}

.cell-reefer {
  position: absolute;
  top: 1px;
  right: 2px;
  font-size: 8px;
}

.cell-hold {
  position: absolute;
  bottom: 1px;
  right: 2px;
  font-size: 8px;
}

.yard-compass {
  display: flex;
  justify-content: space-between;
  margin-top: 10px;
  padding: 0 28px;
}

.compass-sea, .compass-gate {
  font-size: 11px;
  color: #334155;
}
</style>

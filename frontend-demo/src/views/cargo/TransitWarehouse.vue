<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import CargoBizLinks from '@/components/CargoBizLinks.vue'

const activeTab = ref('inventory')

const kpis = ref([
  { label: '在库货物', value: 286, unit: '票', color: '#0ea5e9' },
  { label: '在库重量', value: '12,460', unit: '吨', color: '#10b981' },
  { label: '库区占用率', value: '63', unit: '%', color: '#f59e0b' },
  { label: '今日入库', value: 34, unit: '票', color: '#6366f1' },
  { label: '今日出库', value: 28, unit: '票', color: '#14b8a6' },
  { label: '滞留超期', value: 5, unit: '票', color: '#ef4444' },
])

// 库区布局
const warehouseZones = ref([
  { zone: 'WH-A', name: 'A区仓', capacity: 3000, used: 1800, temp: '常温', type: '普通货' },
  { zone: 'WH-B', name: 'B区仓', capacity: 3000, used: 2400, temp: '常温', type: '包件货' },
  { zone: 'WH-C', name: 'C区仓', capacity: 2500, used: 1000, temp: '低温5°C', type: '冷藏货' },
  { zone: 'WH-D', name: 'D区仓', capacity: 2000, used: 1800, temp: '常温', type: '危化品' },
])

const inventory = ref([
  { id: 'TW001', cargoName: '进口设备零部件', customer: '机电进出口', weight: 420, qty: '12箱', zone: 'WH-A', location: 'A-03-02', inDate: '2024-05-15', planOutDate: '2024-05-22', daysLeft: 2, status: '在库' },
  { id: 'TW002', cargoName: '出口服装', customer: '华南纺织', weight: 180, qty: '80箱', zone: 'WH-B', location: 'B-07-01', inDate: '2024-05-17', planOutDate: '2024-05-25', daysLeft: 5, status: '在库' },
  { id: 'TW003', cargoName: '进口食品', customer: '粮贸公司', weight: 560, qty: '200件', zone: 'WH-C', location: 'C-01-04', inDate: '2024-05-10', planOutDate: '2024-05-18', daysLeft: -2, status: '超期' },
  { id: 'TW004', cargoName: '化工原料', customer: '石化公司', weight: 1200, qty: '40桶', zone: 'WH-D', location: 'D-02-06', inDate: '2024-05-18', planOutDate: '2024-05-30', daysLeft: 10, status: '在库' },
  { id: 'TW005', cargoName: '进口电子元件', customer: '科技贸易', weight: 88, qty: '6托盘', zone: 'WH-A', location: 'A-10-01', inDate: '2024-05-19', planOutDate: '2024-05-21', daysLeft: 1, status: '预提' },
])

const inOutRecords = ref([
  { id: 'IO001', type: '入库', cargo: '散装肥料', customer: '农资公司', weight: 800, zone: 'WH-A', time: '09:12', operator: '张明', remark: '随船入库' },
  { id: 'IO002', type: '出库', cargo: '出口机械', customer: '工程设备', weight: 1200, zone: 'WH-B', time: '10:35', operator: '李华', remark: '客户自提' },
  { id: 'IO003', type: '入库', cargo: '进口粮食', customer: '粮贸公司', weight: 560, zone: 'WH-C', time: '11:08', operator: '王刚', remark: '中转暂存' },
  { id: 'IO004', type: '移库', cargo: '包件货物', customer: '华南贸易', weight: 320, zone: 'WH-B→WH-A', time: '13:20', operator: '赵国', remark: '腾位移库' },
])

function handleCheckout(row: typeof inventory.value[0]) {
  ElMessage.success(`${row.cargoName} 出库单已生成，等待确认`)
}
</script>

<template>
  <div class="page">
    <CargoBizLinks biz-type="TRANSIT" title="中转库业务" />
    <div class="kpi-row">
      <div v-for="k in kpis" :key="k.label" class="kpi-card">
        <div class="kpi-val" :style="{ color: k.color }">{{ k.value }}<span class="kpi-unit">{{ k.unit }}</span></div>
        <div class="kpi-lbl">{{ k.label }}</div>
      </div>
    </div>

    <!-- 库区概览 -->
    <div class="zone-row">
      <div v-for="z in warehouseZones" :key="z.zone" class="zone-card">
        <div class="zone-header">
          <span class="zone-name">{{ z.name }}</span>
          <el-tag size="small" :type="z.used / z.capacity > 0.85 ? 'danger' : z.used / z.capacity > 0.7 ? 'warning' : 'success'">
            {{ Math.round(z.used / z.capacity * 100) }}%
          </el-tag>
        </div>
        <div class="zone-bar">
          <div
            class="zone-fill"
            :style="{
              width: (z.used / z.capacity * 100) + '%',
              background: z.used / z.capacity > 0.85 ? '#ef4444' : z.used / z.capacity > 0.7 ? '#f59e0b' : '#10b981',
            }"
          />
        </div>
        <div class="zone-meta">{{ z.used.toLocaleString() }} / {{ z.capacity.toLocaleString() }} 吨</div>
        <div class="zone-info">{{ z.temp }} · {{ z.type }}</div>
      </div>
    </div>

    <div class="content-card">
      <el-tabs v-model="activeTab">
        <el-tab-pane label="库存台账" name="inventory">
          <el-table :data="inventory" stripe row-class-name="table-row">
            <el-table-column prop="id" label="入库单" width="80" />
            <el-table-column prop="cargoName" label="货物名称" width="130" />
            <el-table-column prop="customer" label="货主" width="100" />
            <el-table-column prop="weight" label="重量(吨)" width="90" />
            <el-table-column prop="qty" label="数量" width="80" />
            <el-table-column prop="zone" label="库区" width="75" />
            <el-table-column prop="location" label="货位" width="90" />
            <el-table-column prop="inDate" label="入库日期" width="110" />
            <el-table-column prop="planOutDate" label="计划出库" width="110" />
            <el-table-column label="剩余天数" width="90">
              <template #default="{ row }">
                <span :style="{ color: row.daysLeft < 0 ? '#ef4444' : row.daysLeft <= 2 ? '#f59e0b' : '#10b981', fontWeight: '600' }">
                  {{ row.daysLeft < 0 ? `超${Math.abs(row.daysLeft)}天` : `${row.daysLeft}天` }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="75">
              <template #default="{ row }">
                <el-tag :type="row.status === '超期' ? 'danger' : row.status === '预提' ? 'warning' : 'success'" size="small">{{ row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="110">
              <template #default="{ row }">
                <el-button link type="primary" size="small">查看</el-button>
                <el-button link type="success" size="small" @click="handleCheckout(row)">出库</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="出入库记录" name="records">
          <el-table :data="inOutRecords" stripe>
            <el-table-column prop="id" label="单据号" width="80" />
            <el-table-column label="类型" width="70">
              <template #default="{ row }">
                <el-tag :type="row.type === '入库' ? 'success' : row.type === '出库' ? 'primary' : 'warning'" size="small">{{ row.type }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="cargo" label="货物名称" width="120" />
            <el-table-column prop="customer" label="货主" width="90" />
            <el-table-column prop="weight" label="重量(吨)" width="90" />
            <el-table-column prop="zone" label="库区" width="100" />
            <el-table-column prop="time" label="时间" width="70" />
            <el-table-column prop="operator" label="操作员" width="70" />
            <el-table-column prop="remark" label="备注" />
          </el-table>
        </el-tab-pane>
      </el-tabs>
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
.zone-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.zone-card { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.zone-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.zone-name { font-size: 14px; font-weight: 600; color: #303133; }
.zone-bar { height: 8px; background: #f0f0f0; border-radius: 4px; overflow: hidden; margin-bottom: 6px; }
.zone-fill { height: 100%; border-radius: 4px; transition: width 0.5s; }
.zone-meta { font-size: 12px; color: #606266; }
.zone-info { font-size: 11px; color: #94a3b8; margin-top: 3px; }
.content-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
</style>

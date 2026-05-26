<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

const router = useRouter()

const costItems = ref([
  { code: 'LABOR', name: '人工成本', category: '直接成本', unit: '元/工时', defaultRate: 85, allocRule: '按作业工时', status: 'ACTIVE' },
  { code: 'EQUIP', name: '设备折旧', category: '直接成本', unit: '元/小时', defaultRate: 1200, allocRule: '按设备作业时长', status: 'ACTIVE' },
  { code: 'ENERGY_E', name: '工业用电', category: '能源成本', unit: '元/kWh', defaultRate: 0.82, allocRule: '按电表/IoT采集', status: 'ACTIVE' },
  { code: 'ENERGY_D', name: '柴油', category: '能源成本', unit: '元/升', defaultRate: 8.2, allocRule: '按加油记录', status: 'ACTIVE' },
  { code: 'SHORE', name: '岸电', category: '能源成本', unit: '元/kWh', defaultRate: 0.65, allocRule: '按船舶接电时长', status: 'ACTIVE' },
  { code: 'OUTSRC', name: '外包作业', category: '直接成本', unit: '元/吨', defaultRate: 12, allocRule: '按外包结算量', status: 'ACTIVE' },
  { code: 'REPAIR', name: '维修备件', category: '间接成本', unit: '元/次', defaultRate: 0, allocRule: '按维修工单', status: 'ACTIVE' },
  { code: 'DOWN', name: '停机损失', category: '间接成本', unit: '元/小时', defaultRate: 3800, allocRule: '按停机时长估算', status: 'ACTIVE' },
  { code: 'OTHER', name: '其他杂费', category: '间接成本', unit: '元/票', defaultRate: 0, allocRule: '按作业单固定分摊', status: 'ACTIVE' },
])

const allocRules = ref([
  { bizType: '散杂货', object: '作业单', labor: 35, equip: 40, energy: 18, other: 7, note: '门机+皮带为主' },
  { bizType: '集装箱', object: '作业单', labor: 28, equip: 45, energy: 20, other: 7, note: '岸桥+集卡为主' },
  { bizType: '中转库', object: '库区作业', labor: 40, equip: 35, energy: 15, other: 10, note: '叉车+仓储时长' },
  { bizType: '废土外运', object: '车次/时窗', labor: 15, equip: 25, energy: 10, other: 50, note: '外协车辆+消纳为主' },
])

function handleSave() {
  ElMessage.success('成本科目与分摊规则已保存')
}
</script>

<template>
  <div class="page">
    <div class="top-bar">
      <span class="page-title">成本科目与分摊规则</span>
      <div class="top-actions">
        <el-button size="small" plain @click="router.push('/cost/analysis')">← 成本分析</el-button>
        <el-button type="primary" size="small" @click="handleSave">保存配置</el-button>
      </div>
    </div>

    <el-alert type="info" :closable="false" show-icon style="margin-bottom:12px">
      成本科目定义计费口径；分摊规则按货种业务类型将人工、设备、能源等费用归集到作业单。分摊比例合计须为 100%，缺少计量数据时不计算单吨成本。
    </el-alert>

    <div class="table-card">
      <div class="card-header">
        <span class="card-title">成本科目库</span>
        <el-button size="small" type="primary" plain>新增科目</el-button>
      </div>
      <el-table :data="costItems" stripe size="small">
        <el-table-column prop="code" label="编码" width="90" />
        <el-table-column prop="name" label="科目名称" width="110" />
        <el-table-column prop="category" label="类别" width="90" />
        <el-table-column label="默认单价" width="120">
          <template #default="{ row }">{{ row.defaultRate }} {{ row.unit }}</template>
        </el-table-column>
        <el-table-column prop="allocRule" label="归集方式" min-width="160" />
        <el-table-column label="状态" width="80">
          <template #default>
            <el-tag type="success" size="small">启用</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="table-card" style="margin-top:14px">
      <div class="card-header">
        <span class="card-title">按业务类型分摊规则</span>
      </div>
      <el-table :data="allocRules" stripe size="small">
        <el-table-column prop="bizType" label="业务类型" width="100" />
        <el-table-column prop="object" label="归集对象" width="110" />
        <el-table-column label="人工%" width="75">
          <template #default="{ row }"><span style="color:#10b981;font-weight:600">{{ row.labor }}%</span></template>
        </el-table-column>
        <el-table-column label="设备%" width="75">
          <template #default="{ row }"><span style="color:#0ea5e9;font-weight:600">{{ row.equip }}%</span></template>
        </el-table-column>
        <el-table-column label="能源%" width="75">
          <template #default="{ row }"><span style="color:#f59e0b;font-weight:600">{{ row.energy }}%</span></template>
        </el-table-column>
        <el-table-column label="其他%" width="75">
          <template #default="{ row }">{{ row.other }}%</template>
        </el-table-column>
        <el-table-column label="合计" width="70">
          <template #default="{ row }">
            <el-tag :type="row.labor+row.equip+row.energy+row.other===100?'success':'danger'" size="small">
              {{ row.labor+row.equip+row.energy+row.other }}%
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="note" label="说明" min-width="140" />
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.top-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.page-title { font-size: 17px; font-weight: 700; color: #1e293b; }
.top-actions { display: flex; gap: 8px; }
.table-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.card-title { font-size: 15px; font-weight: 600; color: #303133; }
</style>

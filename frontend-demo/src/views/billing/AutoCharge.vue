<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { demoCharges, demoMeasurements, resolveFreightUnitPrice } from '@/demo/store'

const router = useRouter()

const charges = computed(() =>
  demoCharges.value.map((c) => {
    const m = demoMeasurements.value.find(x => x.workOrderNo === c.workOrderNo)
    const tax = Math.round(c.amount * 0.13)
    return {
      no: c.no,
      orderNo: c.orderNo,
      workOrderNo: c.workOrderNo,
      sourceType: '作业计量',
      sourceNo: m?.no ?? '—',
      customer: c.customer,
      feeItem: '装卸费',
      quantity: m?.netTon ?? 0,
      unit: '吨',
      unitPrice: m ? resolveFreightUnitPrice(m.cargoType, c.customer) : 0,
      amount: m ? Math.round(m.netTon * resolveFreightUnitPrice(m.cargoType, c.customer)) : c.amount,
      tax,
      total: m ? Math.round(m.netTon * resolveFreightUnitPrice(m.cargoType, c.customer) * 1.13) : c.total,
      status: c.status,
      createdAt: '10:30',
    }
  }),
)

const feeItemStats = [
  { item: '装卸费', count: 4, amount: 141769 },
  { item: '仓储费', count: 0, amount: 0 },
  { item: '滞港费', count: 1, amount: 1831 },
  { item: '过磅费', count: 1, amount: 136 },
  { item: '港杂费', count: 0, amount: 0 },
]

const statusMap: Record<string, { label: string; type: 'success' | 'warning' | 'info' | 'danger' | 'primary' }> = {
  DRAFT: { label: '草稿', type: 'info' },
  CALCULATED: { label: '已计费', type: 'primary' },
  STATEMENT: { label: '已入账单', type: 'success' },
  CANCELLED: { label: '已作废', type: 'danger' },
}

function handleGenerate(row: (typeof charges.value)[0]) {
  const raw = demoCharges.value.find(c => c.no === row.no)
  const m = demoMeasurements.value.find(x => x.workOrderNo === row.workOrderNo)
  if (raw && m) {
    const unitPrice = resolveFreightUnitPrice(m.cargoType, row.customer)
    raw.amount = Math.round(m.netTon * unitPrice)
    raw.total = Math.round(raw.amount * 1.13)
    row.amount = raw.amount
    row.unitPrice = unitPrice
    row.total = raw.total
  }
  if (raw) {
    raw.status = 'CALCULATED'
    if (m) raw.total = Math.round(raw.amount * 1.13)
  }
  ElMessage.success(m ? `已按运价 ¥${row.unitPrice}/${row.unit.replace('元/', '')} 计费` : `费用 ${row.no} 已计算`)
}

function handleAddToStatement(row: (typeof charges.value)[0]) {
  const raw = demoCharges.value.find(c => c.no === row.no)
  if (raw) raw.status = 'STATEMENT'
  ElMessage.success(`${row.no} 已加入结算单`)
}

const totalAmount = computed(() => charges.value.reduce((s, r) => s + r.total, 0))
</script>

<template>
  <div class="page">
    <!-- 费用项统计 -->
    <div class="fee-summary">
      <div v-for="f in feeItemStats" :key="f.item" class="fee-card">
        <div class="fee-name">{{ f.item }}</div>
        <div class="fee-count">{{ f.count }} 条</div>
        <div class="fee-amount">¥{{ f.amount.toLocaleString() }}</div>
      </div>
      <div class="fee-card total-card">
        <div class="fee-name">合计应收</div>
        <div class="fee-count">{{ charges.length }} 条</div>
        <div class="fee-amount" style="color: #0ea5e9">¥{{ totalAmount.toLocaleString() }}</div>
      </div>
    </div>

    <!-- 费用列表 -->
    <div class="table-card">
      <div class="table-header">
        <span class="table-title">自动计费记录</span>
        <div style="display:flex;gap:8px">
          <el-button size="small" plain @click="router.push('/operation/measurement')">← 计量记录</el-button>
          <el-button type="primary" size="small" @click="router.push('/billing/settlement')">去结算管理 →</el-button>
          <el-button type="success" size="small">批量生成费用</el-button>
        </div>
      </div>
      <el-table :data="charges" stripe size="small">
        <el-table-column prop="no" label="费用编号" width="150" />
        <el-table-column prop="orderNo" label="业务单号" width="130" />
        <el-table-column prop="sourceType" label="来源类型" width="100" />
        <el-table-column prop="customer" label="客户" width="100" />
        <el-table-column prop="feeItem" label="费用项" width="90" />
        <el-table-column label="计量" width="130">
          <template #default="{ row }">
            {{ row.quantity }} {{ row.unit }} × {{ row.unitPrice }}元
          </template>
        </el-table-column>
        <el-table-column label="税前金额" width="100">
          <template #default="{ row }">¥{{ row.amount.toLocaleString() }}</template>
        </el-table-column>
        <el-table-column label="税额" width="80">
          <template #default="{ row }">¥{{ row.tax.toLocaleString() }}</template>
        </el-table-column>
        <el-table-column label="含税合计" width="110">
          <template #default="{ row }">
            <span style="font-weight: 700; color: #0ea5e9">¥{{ row.total.toLocaleString() }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status].type" size="small">{{ statusMap[row.status].label }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="生成时间" width="80" />
        <el-table-column label="操作" width="130">
          <template #default="{ row }">
            <el-button
              v-if="row.status === 'DRAFT'"
              type="primary"
              size="small"
              @click="handleGenerate(row)"
            >
              计费
            </el-button>
            <el-button
              v-if="row.status === 'CALCULATED'"
              type="success" size="small"
              @click="handleAddToStatement(row)"
            >入账单</el-button>
            <el-button
              v-if="row.status === 'STATEMENT'"
              size="small" plain
              @click="router.push(`/billing/settlement?customer=${encodeURIComponent(row.customer)}`)"
            >查看结算 →</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.fee-summary { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin-bottom: 14px; }
.fee-card { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); text-align: center; }
.total-card { background: #eff6ff; border: 1px solid #bfdbfe; }
.fee-name { font-size: 12px; color: #909399; margin-bottom: 4px; }
.fee-count { font-size: 13px; font-weight: 600; color: #303133; }
.fee-amount { font-size: 14px; font-weight: 700; color: #303133; margin-top: 2px; }
.table-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.table-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.table-title { font-size: 15px; font-weight: 600; color: #303133; }
</style>

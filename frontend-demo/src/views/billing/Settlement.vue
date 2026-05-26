<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { demoSettlements } from '@/demo/store'

const router = useRouter()
const route = useRoute()

const queryCustomer = ref('')

function syncQuery() {
  queryCustomer.value = route.query.customer ? decodeURIComponent(String(route.query.customer)) : ''
}

watch(() => route.query, syncQuery, { immediate: true, deep: true })

const displayedSettlements = computed(() => {
  if (!queryCustomer.value) return demoSettlements.value
  return demoSettlements.value.filter(s => s.customer.includes(queryCustomer.value))
})

const statusMap: Record<string, { label: string; type: 'success' | 'warning' | 'info' | 'danger' | 'primary' }> = {
  DRAFT: { label: '草稿', type: 'info' },
  CALCULATED: { label: '已计费', type: 'primary' },
  CONFIRMED: { label: '已确认', type: 'success' },
  INVOICED: { label: '已开票', type: 'success' },
  PAID: { label: '已支付', type: 'success' },
  CANCELLED: { label: '已作废', type: 'danger' },
}

function handleConfirm(row: typeof demoSettlements.value[0]) {
  row.status = 'CONFIRMED'
  row.confirmedAt = new Date().toLocaleDateString('zh-CN')
  ElMessage.success(`结算单 ${row.no} 已确认`)
}

const totalPayable = computed(() => displayedSettlements.value.reduce((s, r) => s + r.payable, 0))
</script>

<template>
  <div class="page">
    <el-alert
      v-if="queryCustomer"
      type="info"
      :closable="true"
      show-icon
      style="margin-bottom:12px"
    >
      <template #title>
        已筛选客户：{{ queryCustomer }}
        <el-button link type="primary" size="small" @click="router.push('/billing/settlement')">查看全部</el-button>
      </template>
    </el-alert>

    <div class="summary-row">
      <div class="scard">
        <div class="scard-num">{{ displayedSettlements.length }}</div>
        <div class="scard-lbl">结算单总数</div>
      </div>
      <div class="scard" style="color: #0ea5e9">
        <div class="scard-num">{{ (totalPayable / 10000).toFixed(2) }}万</div>
        <div class="scard-lbl">应收总额</div>
      </div>
      <div class="scard" style="color: #10b981">
        <div class="scard-num">{{ displayedSettlements.filter(s => s.status === 'PAID').length }}</div>
        <div class="scard-lbl">已支付</div>
      </div>
      <div class="scard" style="color: #f59e0b">
        <div class="scard-num">{{ displayedSettlements.filter(s => ['CALCULATED', 'CONFIRMED'].includes(s.status)).length }}</div>
        <div class="scard-lbl">待支付</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">结算单管理</span>
        <div style="display:flex;gap:8px">
          <el-button size="small" plain @click="router.push('/billing/auto-charge')">← 自动计费</el-button>
          <el-button type="success" size="small" @click="router.push('/billing/finance-sync')">推送财务系统 →</el-button>
          <el-button type="primary" size="small">生成结算单</el-button>
        </div>
      </div>
      <el-table :data="displayedSettlements" stripe size="small">
        <el-table-column prop="no" label="结算单号" width="170" />
        <el-table-column prop="orderNo" label="业务单号" width="130" />
        <el-table-column prop="customer" label="客户" width="130" />
        <el-table-column prop="period" label="结算周期" width="200" />
        <el-table-column label="账面金额" width="120">
          <template #default="{ row }">¥ {{ row.totalAmount.toLocaleString() }}</template>
        </el-table-column>
        <el-table-column label="税额" width="100">
          <template #default="{ row }">¥ {{ row.taxAmount.toLocaleString() }}</template>
        </el-table-column>
        <el-table-column label="应付金额" width="130">
          <template #default="{ row }">
            <span style="font-weight: 700; color: #0ea5e9">¥ {{ row.payable.toLocaleString() }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type" size="small">{{ statusMap[row.status]?.label }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建日期" width="110" />
        <el-table-column label="操作" width="140">
          <template #default="{ row }">
            <el-button v-if="row.status === 'CALCULATED'" type="success" size="small" @click="handleConfirm(row)">确认</el-button>
            <el-button
              v-if="['CONFIRMED','PAID'].includes(row.status)"
              type="primary" size="small" plain
              @click="router.push('/billing/finance-sync')"
            >推送财务 →</el-button>
            <el-button v-else size="small" plain>查看</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.summary-row { display: flex; gap: 14px; margin-bottom: 14px; }
.scard { background: #fff; border-radius: 8px; padding: 16px 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.scard-num { font-size: 26px; font-weight: 700; line-height: 1; }
.scard-lbl { font-size: 12px; color: #909399; margin-top: 4px; }
.card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.card-title { font-size: 15px; font-weight: 600; color: #303133; }
</style>

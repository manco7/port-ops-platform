<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const bills = ref([
  { no: 'BILL202605250001', customer: '华能电力', period: '2026-05-01 ~ 2026-05-25', itemCount: 12, amount: 486200, status: 'SENT', sentAt: '05-25 09:00', confirmedAt: '', onlineLink: 'https://port.demo/bill/001' },
  { no: 'BILL202605250002', customer: '宝钢集团', period: '2026-05-01 ~ 2026-05-25', itemCount: 18, amount: 654800, status: 'CONFIRMED', sentAt: '05-25 09:05', confirmedAt: '05-25 11:30', onlineLink: 'https://port.demo/bill/002' },
  { no: 'BILL202605250003', customer: '中粮集团', period: '2026-05-01 ~ 2026-05-25', itemCount: 8, amount: 145300, status: 'DRAFT', sentAt: '', confirmedAt: '', onlineLink: '' },
  { no: 'BILL202605250004', customer: '招商局港口', period: '2026-05-01 ~ 2026-05-25', itemCount: 32, amount: 1238600, status: 'PAID', sentAt: '05-24 15:00', confirmedAt: '05-24 17:00', onlineLink: 'https://port.demo/bill/004' },
])

const statusMap: Record<string, { label: string; type: 'success' | 'warning' | 'info' | 'danger' | 'primary' }> = {
  DRAFT: { label: '草稿', type: 'info' },
  SENT: { label: '已发送', type: 'primary' },
  CONFIRMED: { label: '已确认', type: 'success' },
  DISPUTED: { label: '有争议', type: 'danger' },
  PAID: { label: '已支付', type: 'success' },
}

function handleSend(row: typeof bills.value[0]) {
  row.status = 'SENT'
  row.sentAt = new Date().toLocaleString('zh-CN')
  ElMessage.success(`账单 ${row.no} 已发送给客户`)
}

function handleConfirm(row: typeof bills.value[0]) {
  row.status = 'CONFIRMED'
  row.confirmedAt = new Date().toLocaleString('zh-CN')
  ElMessage.success(`账单 ${row.no} 客户已确认`)
}
</script>

<template>
  <div class="page">
    <div class="table-card">
      <div class="table-header">
        <span class="table-title">电子账单</span>
        <div class="header-actions">
          <el-button size="small" plain>
            <el-icon><Download /></el-icon>批量导出PDF
          </el-button>
          <el-button type="primary" size="small">
            <el-icon><Plus /></el-icon>生成账单
          </el-button>
        </div>
      </div>
      <el-table :data="bills" stripe size="small">
        <el-table-column prop="no" label="账单编号" width="190" />
        <el-table-column prop="customer" label="客户" width="130" />
        <el-table-column prop="period" label="账期" width="200" />
        <el-table-column prop="itemCount" label="明细条数" width="90" />
        <el-table-column label="账单金额" width="130">
          <template #default="{ row }">
            <span style="font-weight: 700; color: #0ea5e9">¥{{ row.amount.toLocaleString() }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status].type" size="small">{{ statusMap[row.status].label }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="发送时间" width="150">
          <template #default="{ row }">{{ row.sentAt || '---' }}</template>
        </el-table-column>
        <el-table-column label="确认时间" width="150">
          <template #default="{ row }">{{ row.confirmedAt || '---' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="160">
          <template #default="{ row }">
            <el-button v-if="row.status === 'DRAFT'" type="primary" size="small" @click="handleSend(row)">发送</el-button>
            <el-button v-if="row.status === 'SENT'" type="success" size="small" @click="handleConfirm(row)">确认</el-button>
            <el-button v-if="row.onlineLink" size="small" plain>在线查看</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.table-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.table-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.table-title { font-size: 15px; font-weight: 600; color: #303133; }
.header-actions { display: flex; gap: 8px; }
</style>

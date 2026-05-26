<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { demoCustomers, customerOrderStats, type DemoCustomer } from '@/demo/store'

const router = useRouter()

const creditColors: Record<string, string> = {
  AAA: '#10b981', AA: '#0ea5e9', A: '#6366f1', B: '#f59e0b', C: '#ef4444',
}

const rows = computed(() =>
  demoCustomers.value.map((c) => {
    const stats = customerOrderStats(c.shortName)
    return { ...c, ...stats }
  }),
)

function goContracts(c: DemoCustomer) {
  router.push(`/sales/contracts?customer=${encodeURIComponent(c.shortName)}`)
}

function goSettlement(c: DemoCustomer) {
  router.push(`/billing/settlement?customer=${encodeURIComponent(c.shortName)}`)
}

function goCost(c: DemoCustomer) {
  router.push(`/cost/analysis?customer=${encodeURIComponent(c.shortName)}`)
}

function goKanban(c: DemoCustomer) {
  const first = customerOrderStats(c.shortName).orders.find(o => o.stage < 8)
  if (first) {
    router.push(`/cockpit/kanban?highlight=${first.id}`)
  } else {
    router.push('/cockpit/kanban')
  }
}

function goShip(c: DemoCustomer) {
  const ship = customerOrderStats(c.shortName).orders.find(o => o.stage >= 2 && o.stage < 8)
  if (ship) {
    router.push(`/dispatch/ship?ship=${encodeURIComponent(ship.shipName)}`)
  } else {
    router.push('/dispatch/ship')
  }
}
</script>

<template>
  <div class="page">
    <div class="card">
      <div class="card-header">
        <span class="card-title">客户管理</span>
        <span class="card-hint">客户与业务看板、结算、成本同源联动</span>
        <el-button type="primary" size="small">
          <el-icon><Plus /></el-icon>新建客户
        </el-button>
      </div>
      <el-table :data="rows" stripe size="small">
        <el-table-column prop="code" label="客户编码" width="90" />
        <el-table-column prop="name" label="客户名称" min-width="180" />
        <el-table-column prop="type" label="类型" width="90" />
        <el-table-column prop="category" label="主要货种" width="90" />
        <el-table-column label="在途业务" width="88">
          <template #default="{ row }">
            <el-tag v-if="row.activeShips" type="warning" size="small">{{ row.activeShips }} 艘</el-tag>
            <span v-else class="muted">—</span>
          </template>
        </el-table-column>
        <el-table-column label="信用等级" width="90">
          <template #default="{ row }">
            <el-tag :style="{ background: creditColors[row.credit] + '22', color: creditColors[row.credit], borderColor: 'transparent' }" size="small">
              {{ row.credit }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="manager" label="对接人" width="90" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'info'" size="small">
              {{ row.status === 'ACTIVE' ? '合作中' : '已停合作' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="业务穿透" width="320" fixed="right">
          <template #default="{ row }: { row: typeof rows.value[0] }">
            <el-button size="small" link type="primary" @click="goContracts(row)">合同</el-button>
            <el-button size="small" link type="primary" @click="goSettlement(row)">结算</el-button>
            <el-button size="small" link type="warning" @click="goCost(row)">成本</el-button>
            <el-button size="small" link @click="goKanban(row)">看板</el-button>
            <el-button v-if="row.activeShips" size="small" link @click="goShip(row)">船舶</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.card-header { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
.card-title { font-size: 15px; font-weight: 600; color: #303133; flex: 1; }
.card-hint { font-size: 12px; color: #909399; }
.muted { color: #c0c4cc; font-size: 12px; }
</style>

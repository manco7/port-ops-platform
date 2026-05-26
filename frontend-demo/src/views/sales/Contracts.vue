<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

const router = useRouter()

// ── 合同数据（含执行量字段）──────────────────────────
const contracts = ref([
  {
    id: '1', no: 'HT20230001', customer: '华能电力', type: '装卸合同', cargo: '煤炭',
    startDate: '2023-01-01', endDate: '2025-12-31',
    amount: 1200, unit: '元/吨',
    contractTon: 360000,   // 合同总量（吨）
    executedTon: 287400,   // 已执行量
    status: 'ACTIVE', approval: 'APPROVED',
    settledAmt: 34488000,  // 已结算金额（元）
    pendingAmt: 864000,    // 待结算金额
  },
  {
    id: '2', no: 'HT20230012', customer: '宝钢集团', type: '装卸合同', cargo: '铁矿石',
    startDate: '2023-06-01', endDate: '2026-05-31',
    amount: 980, unit: '元/吨',
    contractTon: 600000, executedTon: 312000,
    status: 'ACTIVE', approval: 'APPROVED',
    settledAmt: 28704000, pendingAmt: 2156000,
  },
  {
    id: '3', no: 'HT20240003', customer: '中粮集团', type: '仓储合同', cargo: '大豆',
    startDate: '2024-01-01', endDate: '2026-12-31',
    amount: 18, unit: '元/吨·月',
    contractTon: 120000, executedTon: 58200,
    status: 'ACTIVE', approval: 'APPROVED',
    settledAmt: 1047600, pendingAmt: 109200,
  },
  {
    id: '4', no: 'HT20240021', customer: '招商局港口', type: '包干合同', cargo: '集装箱',
    startDate: '2024-03-01', endDate: '2027-02-28',
    amount: 450, unit: '元/箱',
    contractTon: 200000, executedTon: 68400,  // 箱数（TEU）
    status: 'ACTIVE', approval: 'APPROVED',
    settledAmt: 30780000, pendingAmt: 1080000,
  },
  {
    id: '5', no: 'HT20260001', customer: '广州港务局', type: '装卸合同', cargo: '综合',
    startDate: '2026-06-01', endDate: '2028-05-31',
    amount: 1100, unit: '元/吨',
    contractTon: 500000, executedTon: 0,
    status: 'PENDING', approval: 'PENDING',
    settledAmt: 0, pendingAmt: 0,
  },
  {
    id: '6', no: 'HT20220008', customer: '五矿资源', type: '装卸合同', cargo: '矿石',
    startDate: '2022-09-01', endDate: '2026-04-30',
    amount: 960, unit: '元/吨',
    contractTon: 400000, executedTon: 398200,
    status: 'EXPIRED', approval: 'APPROVED',
    settledAmt: 38227200, pendingAmt: 0,
  },
])

const statusMap: Record<string, { label: string; type: 'success' | 'warning' | 'info' | 'danger' }> = {
  ACTIVE:     { label: '执行中', type: 'success' },
  PENDING:    { label: '审批中', type: 'warning' },
  EXPIRED:    { label: '已到期', type: 'info' },
  TERMINATED: { label: '已终止', type: 'danger' },
}

// ── KPI 汇总 ─────────────────────────────────────────
const activeContracts  = computed(() => contracts.value.filter(c => c.status === 'ACTIVE'))
const totalSettled     = computed(() => contracts.value.reduce((s, c) => s + c.settledAmt, 0))
const totalPending     = computed(() => contracts.value.reduce((s, c) => s + c.pendingAmt, 0))
const expiringSoon     = computed(() => contracts.value.filter(c => {
  const days = (new Date(c.endDate).getTime() - Date.now()) / 86400000
  return days > 0 && days < 90 && c.status === 'ACTIVE'
}))

function execProgress(c: typeof contracts.value[0]) {
  if (!c.contractTon) return 0
  return Math.min(100, Math.round(c.executedTon / c.contractTon * 100))
}
function execProgressColor(pct: number) {
  if (pct >= 90) return '#10b981'
  if (pct >= 50) return '#0ea5e9'
  return '#f59e0b'
}
function daysLeft(endDate: string) {
  return Math.ceil((new Date(endDate).getTime() - Date.now()) / 86400000)
}

// ── 计费规则 ──────────────────────────────────────────
const priceRules = ref([
  { contractNo: 'HT20230001', feeItem: '装卸费', model: '阶梯', tier1: '≤1万吨：1200元/吨', tier2: '1~3万吨：1100元/吨', tier3: '>3万吨：1050元/吨' },
  { contractNo: 'HT20230012', feeItem: '装卸费', model: '固定', tier1: '980元/吨', tier2: '', tier3: '' },
])

// ── 操作 ─────────────────────────────────────────────
const selectedContract = ref<typeof contracts.value[0] | null>(null)

function handleApprove(row: typeof contracts.value[0]) {
  row.approval = 'APPROVED'
  row.status = 'ACTIVE'
  ElMessage.success(`合同 ${row.no} 已审批通过，计费规则已同步至自动计费模块`)
}
function openDetail(row: typeof contracts.value[0]) {
  selectedContract.value = row
}
function goToSettlement(customer: string) {
  router.push(`/billing/settlement?customer=${encodeURIComponent(customer)}`)
}
function goToBilling() {
  router.push('/billing/auto-charge')
}

function goToCost(customer: string) {
  router.push(`/cost/analysis?tab=profit&customer=${encodeURIComponent(customer)}`)
}
</script>

<template>
  <div class="page">

    <!-- KPI 概览 -->
    <div class="kpi-row">
      <div class="kpi-card">
        <div class="kpi-num" style="color:#10b981">{{ activeContracts.length }}</div>
        <div class="kpi-lbl">执行中合同</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-num" style="color:#0ea5e9">{{ (totalSettled/10000).toFixed(0) }}万</div>
        <div class="kpi-lbl">累计已结算</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-num" style="color:#f59e0b">{{ (totalPending/10000).toFixed(0) }}万</div>
        <div class="kpi-lbl">待结算金额</div>
      </div>
      <div class="kpi-card" :class="{ 'kpi-warn': expiringSoon.length > 0 }">
        <div class="kpi-num" :style="{ color: expiringSoon.length ? '#ef4444' : '#64748b' }">
          {{ expiringSoon.length }}
        </div>
        <div class="kpi-lbl">90天内到期</div>
      </div>
      <div class="kpi-card" style="flex:1;cursor:pointer" @click="goToBilling()">
        <div class="kpi-num" style="color:#6366f1">{{ contracts.filter(c=>c.pendingAmt>0).length }}</div>
        <div class="kpi-lbl">有待收款合同 → 去计费</div>
      </div>
    </div>

    <!-- 到期预警横幅 -->
    <el-alert
      v-if="expiringSoon.length"
      type="warning"
      :closable="false"
      show-icon
      style="margin-bottom:12px"
    >
      <template #title>
        合同到期预警：{{ expiringSoon.map(c => c.no + '（' + c.customer + '，剩余' + daysLeft(c.endDate) + '天）').join('；') }}
      </template>
      <template #default>
        请及时联系客户跟进续约，或在系统发起续签流程。
      </template>
    </el-alert>

    <!-- 合同列表 + 执行进度 -->
    <div class="table-card">
      <div class="table-header">
        <span class="table-title">合同管理</span>
        <el-button size="small" plain @click="router.push('/cost/analysis')">成本毛利 →</el-button>
        <el-button type="primary" size="small">
          <el-icon><Plus /></el-icon>新建合同
        </el-button>
      </div>
      <el-table
        :data="contracts" stripe size="small"
        @row-click="openDetail"
        row-class-name="clickable-row"
      >
        <el-table-column prop="no" label="合同编号" width="130" />
        <el-table-column prop="customer" label="客户" width="120" />
        <el-table-column prop="type" label="类型" width="90" />
        <el-table-column prop="cargo" label="货种" width="75" />
        <el-table-column label="计费标准" width="160">
          <template #default="{ row }">{{ row.amount }} {{ row.unit }}</template>
        </el-table-column>
        <!-- 执行进度 -->
        <el-table-column label="合同执行进度" min-width="180">
          <template #default="{ row }">
            <div v-if="row.status === 'ACTIVE' || row.status === 'EXPIRED'">
              <div class="exec-header">
                <span class="exec-done">{{ (row.executedTon / 10000).toFixed(1) }}万</span>
                <span class="exec-sep"> / </span>
                <span class="exec-total">{{ (row.contractTon / 10000).toFixed(1) }}万吨</span>
                <span class="exec-pct" :style="{ color: execProgressColor(execProgress(row)) }">
                  {{ execProgress(row) }}%
                </span>
              </div>
              <el-progress
                :percentage="execProgress(row)"
                :stroke-width="5"
                :color="execProgressColor(execProgress(row))"
                :show-text="false"
              />
            </div>
            <span v-else class="exec-na">--</span>
          </template>
        </el-table-column>
        <!-- 到期 -->
        <el-table-column label="到期日" width="110">
          <template #default="{ row }">
            <span :style="{ color: daysLeft(row.endDate) < 90 && row.status === 'ACTIVE' ? '#ef4444' : '' }">
              {{ row.endDate }}
            </span>
            <el-tag
              v-if="daysLeft(row.endDate) < 90 && row.status === 'ACTIVE'"
              type="danger" size="small" style="margin-left:4px"
            >{{ daysLeft(row.endDate) }}天</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="85">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type" size="small">
              {{ statusMap[row.status]?.label }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="190">
          <template #default="{ row }">
            <el-button
              v-if="row.approval === 'PENDING'"
              type="success" size="small"
              @click.stop="handleApprove(row)"
            >审批通过</el-button>
            <el-button
              v-if="row.status === 'ACTIVE'"
              size="small" plain
              @click.stop="goToSettlement(row.customer)"
            >查看结算 →</el-button>
            <el-button size="small" plain @click.stop="openDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 合同详情侧面板 -->
    <el-drawer
      v-model="selectedContract"
      :title="selectedContract?.no + ' — ' + selectedContract?.customer"
      size="420px"
      direction="rtl"
    >
      <template v-if="selectedContract">
        <div class="drawer-body">
          <!-- 执行进度 -->
          <div class="dr-section">
            <div class="dr-title">合同执行情况</div>
            <div class="exec-detail">
              <div class="ed-row">
                <span>合同货量</span><span>{{ (selectedContract.contractTon / 10000).toFixed(1) }} 万吨</span>
              </div>
              <div class="ed-row">
                <span>已执行</span>
                <span style="color:#0ea5e9;font-weight:600">
                  {{ (selectedContract.executedTon / 10000).toFixed(1) }} 万吨
                  （{{ execProgress(selectedContract) }}%）
                </span>
              </div>
              <div class="ed-row">
                <span>剩余</span>
                <span>{{ ((selectedContract.contractTon - selectedContract.executedTon) / 10000).toFixed(1) }} 万吨</span>
              </div>
              <el-progress
                :percentage="execProgress(selectedContract)"
                :color="execProgressColor(execProgress(selectedContract))"
                :stroke-width="10"
                style="margin-top:10px"
              />
            </div>
          </div>
          <!-- 结算情况 -->
          <div class="dr-section">
            <div class="dr-title">结算情况</div>
            <div class="exec-detail">
              <div class="ed-row">
                <span>已结算</span>
                <span style="color:#10b981;font-weight:600">¥ {{ selectedContract.settledAmt.toLocaleString() }}</span>
              </div>
              <div class="ed-row">
                <span>待结算</span>
                <span style="color:#f59e0b;font-weight:600">¥ {{ selectedContract.pendingAmt.toLocaleString() }}</span>
              </div>
              <div class="ed-row">
                <span>合同到期</span>
                <span :style="{ color: daysLeft(selectedContract.endDate) < 90 ? '#ef4444' : '' }">
                  {{ selectedContract.endDate }}（剩余{{ daysLeft(selectedContract.endDate) }}天）
                </span>
              </div>
            </div>
          </div>
          <!-- 快捷操作 -->
          <div class="dr-actions">
            <el-button type="primary" @click="goToSettlement(selectedContract.customer)" style="width:100%">
              查看该客户结算单 →
            </el-button>
            <el-button @click="goToBilling()" style="width:100%;margin-top:8px">
              查看自动计费记录 →
            </el-button>
          </div>
        </div>
      </template>
    </el-drawer>

    <!-- 计费规则 -->
    <div class="table-card" style="margin-top: 14px">
      <div class="table-header">
        <span class="table-title">计费规则配置</span>
        <el-button size="small" plain @click="router.push('/sales/freight-rates')">运价管理 →</el-button>
      </div>
      <el-table :data="priceRules" stripe size="small">
        <el-table-column prop="contractNo" label="合同号" width="130" />
        <el-table-column prop="feeItem" label="费用项" width="90" />
        <el-table-column prop="model" label="计费模式" width="80">
          <template #default="{ row }">
            <el-tag :type="row.model === '阶梯' ? 'warning' : 'primary'" size="small">{{ row.model }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="tier1" label="第一档" />
        <el-table-column prop="tier2" label="第二档">
          <template #default="{ row }">{{ row.tier2 || '---' }}</template>
        </el-table-column>
        <el-table-column prop="tier3" label="第三档">
          <template #default="{ row }">{{ row.tier3 || '---' }}</template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }

.kpi-row { display: flex; gap: 10px; margin-bottom: 12px; }
.kpi-card {
  background: #fff; border-radius: 8px; padding: 14px 18px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08); text-align: center; min-width: 110px;
  transition: box-shadow 0.15s;
}
.kpi-card:hover { box-shadow: 0 3px 8px rgba(0,0,0,0.12); }
.kpi-card.kpi-warn { border: 1px solid #fca5a5; background: #fff8f8; }
.kpi-num { font-size: 24px; font-weight: 700; line-height: 1; }
.kpi-lbl { font-size: 11px; color: #64748b; margin-top: 4px; }

.table-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.table-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.table-title { font-size: 15px; font-weight: 600; color: #303133; }

.exec-header { display: flex; align-items: baseline; gap: 3px; margin-bottom: 4px; }
.exec-done  { font-size: 13px; font-weight: 600; color: #0ea5e9; }
.exec-sep   { font-size: 12px; color: #94a3b8; }
.exec-total { font-size: 12px; color: #64748b; }
.exec-pct   { font-size: 12px; font-weight: 600; margin-left: 6px; }
.exec-na    { color: #c0c4cc; font-size: 12px; }

.drawer-body { padding: 0 4px; }
.dr-section { margin-bottom: 20px; }
.dr-title { font-size: 14px; font-weight: 600; color: #303133; margin-bottom: 10px; border-left: 3px solid #0ea5e9; padding-left: 8px; }
.exec-detail { background: #f8fafc; border-radius: 8px; padding: 12px; }
.ed-row { display: flex; justify-content: space-between; font-size: 13px; padding: 4px 0; }
.ed-row span:first-child { color: #64748b; }
.dr-actions { margin-top: 16px; }

:global(.clickable-row) { cursor: pointer; }
</style>

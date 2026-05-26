<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

const router = useRouter()
const activeTab = ref('systems')

// ── 系统对接 ──────────────────────────────────────────
const systems = ref([
  { code: 'YONYOU',  name: '用友 NC',       version: 'V6.5',   connected: true,  lastSync: '22:50:00', syncCount: 128, failCount: 0, status: 'OK'    },
  { code: 'KINGDEE', name: '金蝶 K3',       version: 'V15.1',  connected: true,  lastSync: '22:48:30', syncCount: 86,  failCount: 2, status: 'WARN'  },
  { code: 'INSPUR',  name: '浪潮 GS',       version: 'V7.0',   connected: false, lastSync: '18:00:00', syncCount: 0,   failCount: 5, status: 'ERROR' },
  { code: 'BANK',    name: '招商银行企业网银', version: 'API 2.0', connected: true, lastSync: '22:55:00', syncCount: 12,  failCount: 0, status: 'OK'    },
  { code: 'WECHAT',  name: '微信支付商户',   version: 'v3',     connected: true,  lastSync: '22:54:10', syncCount: 3,   failCount: 0, status: 'OK'    },
])

const syncLogs = ref([
  { time: '22:50:00', system: '用友 NC',  type: '应收凭证', direction: 'PUSH', count: 3, status: 'SUCCESS', message: '同步成功' },
  { time: '22:48:30', system: '金蝶 K3',  type: '付款单',   direction: 'PUSH', count: 1, status: 'SUCCESS', message: '同步成功' },
  { time: '22:48:00', system: '金蝶 K3',  type: '发票状态', direction: 'PULL', count: 5, status: 'FAIL',    message: '接口超时，已重试2次' },
  { time: '22:30:00', system: '招商银行',  type: '到账通知', direction: 'PULL', count: 2, status: 'SUCCESS', message: '已更新结算状态' },
  { time: '22:10:00', system: '浪潮 GS',  type: '应收凭证', direction: 'PUSH', count: 0, status: 'FAIL',    message: '连接失败，请检查VPN' },
  { time: '21:50:00', system: '用友 NC',  type: '应收凭证', direction: 'PUSH', count: 5, status: 'SUCCESS', message: '同步成功' },
])

function statusColor(s: string) {
  return s === 'OK' ? '#10b981' : s === 'WARN' ? '#f59e0b' : '#ef4444'
}
function handleTestConnect(row: typeof systems.value[0]) {
  ElMessage.info(`正在测试连接 ${row.name}...`)
  setTimeout(() => {
    if (row.status !== 'ERROR') ElMessage.success(`${row.name} 连接正常`)
    else ElMessage.error(`${row.name} 连接失败，请检查网络和配置`)
  }, 1200)
}
function handleRetry(row: typeof syncLogs.value[0]) {
  row.status = 'SUCCESS'
  row.message = '重试成功'
  ElMessage.success('重试同步成功')
}

// ── 应收账款 ──────────────────────────────────────────
type ARStatus = 'UNPAID' | 'PARTIAL' | 'PAID' | 'OVERDUE'

const receivables = ref([
  { id: 'AR001', invoiceNo: 'FP20260501',  customer: '华能电力',  amount: 3360000, paidAmt: 3360000, balance: 0,       dueDate: '2026-05-20', status: 'PAID'    as ARStatus, settleNo: 'ST20260501', aging: 0   },
  { id: 'AR002', invoiceNo: 'FP20260508',  customer: '宝钢集团',  amount: 2156000, paidAmt: 1500000, balance: 656000,  dueDate: '2026-05-30', status: 'PARTIAL' as ARStatus, settleNo: 'ST20260508', aging: 18  },
  { id: 'AR003', invoiceNo: 'FP20260512',  customer: '中粮集团',  amount:  109200, paidAmt: 0,       balance: 109200,  dueDate: '2026-06-05', status: 'UNPAID'  as ARStatus, settleNo: 'ST20260512', aging: 10  },
  { id: 'AR004', invoiceNo: 'FP20260518',  customer: '招商局港口', amount: 1080000, paidAmt: 0,       balance: 1080000, dueDate: '2026-06-15', status: 'UNPAID'  as ARStatus, settleNo: 'ST20260518', aging: 2   },
  { id: 'AR005', invoiceNo: 'FP20260420',  customer: '振远集团',  amount:  420000, paidAmt: 0,       balance: 420000,  dueDate: '2026-05-05', status: 'OVERDUE' as ARStatus, settleNo: 'ST20260420', aging: 51  },
  { id: 'AR006', invoiceNo: 'FP20260428',  customer: '港运物流',  amount:  680000, paidAmt: 680000,  balance: 0,       dueDate: '2026-05-28', status: 'PAID'    as ARStatus, settleNo: 'ST20260428', aging: 24  },
])

const arStatusMap: Record<ARStatus, { label: string; type: 'success' | 'warning' | 'info' | 'danger' }> = {
  PAID:    { label: '已收款', type: 'success' },
  PARTIAL: { label: '部分收', type: 'warning' },
  UNPAID:  { label: '未收款', type: 'info'    },
  OVERDUE: { label: '已逾期', type: 'danger'  },
}

const arKpis = computed(() => ({
  total:   receivables.value.reduce((s, r) => s + r.amount,   0),
  paid:    receivables.value.reduce((s, r) => s + r.paidAmt,  0),
  pending: receivables.value.reduce((s, r) => s + r.balance,  0),
  overdue: receivables.value.filter(r => r.status === 'OVERDUE').reduce((s, r) => s + r.balance, 0),
}))

function handleConfirmPayment(row: typeof receivables.value[0]) {
  row.paidAmt = row.amount
  row.balance = 0
  row.status  = 'PAID'
  ElMessage.success(`${row.invoiceNo} 已确认收款，将推送至财务系统更新应收凭证`)
}
function handleUrge(row: typeof receivables.value[0]) {
  ElMessage.warning(`已向 ${row.customer} 发送付款提醒（${row.invoiceNo}，欠款 ¥${row.balance.toLocaleString()}）`)
}

// ── 银行对账 ──────────────────────────────────────────
type MatchStatus = 'MATCHED' | 'UNMATCHED' | 'PENDING'

const bankStatements = ref([
  { id: 'BS001', date: '2026-05-25', desc: '华能电力货款', bank: '招商银行', amount: 3360000, matchNo: 'FP20260501', matchStatus: 'MATCHED'   as MatchStatus },
  { id: 'BS002', date: '2026-05-24', desc: '宝钢集团部分付款', bank: '招商银行', amount: 1500000, matchNo: 'FP20260508', matchStatus: 'MATCHED'   as MatchStatus },
  { id: 'BS003', date: '2026-05-25', desc: '港运物流结算款', bank: '招商银行', amount:  680000, matchNo: 'FP20260428', matchStatus: 'MATCHED'   as MatchStatus },
  { id: 'BS004', date: '2026-05-23', desc: '到账—来源不明', bank: '招商银行', amount:  125000, matchNo: '',           matchStatus: 'UNMATCHED' as MatchStatus },
  { id: 'BS005', date: '2026-05-22', desc: '货款收入 TX220522',bank: '招商银行', amount:  380000, matchNo: '',           matchStatus: 'PENDING'   as MatchStatus },
])

const bsStatusMap: Record<MatchStatus, { label: string; type: 'success' | 'warning' | 'info' }> = {
  MATCHED:   { label: '已核销', type: 'success' },
  UNMATCHED: { label: '未匹配', type: 'warning' },
  PENDING:   { label: '待确认', type: 'info'    },
}

function arStatusInfo(status: string) {
  return arStatusMap[status as ARStatus] ?? { label: status, type: 'info' as const }
}
function bsStatusInfo(status: string) {
  return bsStatusMap[status as MatchStatus] ?? { label: status, type: 'info' as const }
}

const unmatched = computed(() => bankStatements.value.filter(b => b.matchStatus !== 'MATCHED'))

function handleMatch(row: typeof bankStatements.value[0]) {
  row.matchNo     = 'FP20260512'
  row.matchStatus = 'MATCHED'
  ElMessage.success(`流水 ${row.id} 已与 ${row.matchNo} 完成核销`)
  // 同步更新应收账款
  const ar = receivables.value.find(r => r.invoiceNo === row.matchNo)
  if (ar) {
    ar.paidAmt = ar.amount
    ar.balance = 0
    ar.status  = 'PAID'
  }
}
</script>

<template>
  <div class="page">
    <el-tabs v-model="activeTab" type="border-card" style="border-radius:8px">

      <!-- ① 系统对接 -->
      <el-tab-pane label="系统对接" name="systems">
        <div class="sys-cards">
          <div v-for="s in systems" :key="s.code" class="sys-card" :class="{ error: s.status === 'ERROR' }">
            <div class="sc-header">
              <span class="sc-name">{{ s.name }}</span>
              <div class="sc-indicator" :style="{ background: statusColor(s.status) }">
                {{ s.status === 'OK' ? '正常' : s.status === 'WARN' ? '警告' : '断开' }}
              </div>
            </div>
            <div class="sc-version">{{ s.version }}</div>
            <div class="sc-stats">
              <span>今日同步 {{ s.syncCount }} 次</span>
              <span v-if="s.failCount > 0" class="sc-fail">{{ s.failCount }} 次失败</span>
            </div>
            <div class="sc-time">最近：{{ s.lastSync }}</div>
            <el-button size="small" plain style="width:100%;margin-top:8px" @click="handleTestConnect(s)">
              测试连接
            </el-button>
          </div>
        </div>
        <div class="table-card">
          <div class="table-header">
            <span class="table-title">同步日志</span>
            <el-button type="primary" size="small">
              <el-icon><Refresh /></el-icon>手动触发同步
            </el-button>
          </div>
          <el-table :data="syncLogs" stripe size="small">
            <el-table-column prop="time" label="时间" width="90" />
            <el-table-column prop="system" label="系统" width="110" />
            <el-table-column prop="type" label="数据类型" width="110" />
            <el-table-column label="方向" width="90">
              <template #default="{ row }">
                <el-tag :type="row.direction === 'PUSH' ? 'primary' : 'warning'" size="small">
                  {{ row.direction === 'PUSH' ? '推送' : '拉取' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="count" label="条数" width="70" />
            <el-table-column label="结果" width="90">
              <template #default="{ row }">
                <el-tag :type="row.status === 'SUCCESS' ? 'success' : 'danger'" size="small">
                  {{ row.status === 'SUCCESS' ? '成功' : '失败' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="message" label="消息" />
            <el-table-column label="操作" width="90">
              <template #default="{ row }">
                <el-button v-if="row.status === 'FAIL'" type="warning" size="small" @click="handleRetry(row)">重试</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>

      <!-- ② 应收账款 -->
      <el-tab-pane name="receivables">
        <template #label>
          应收账款
          <el-badge v-if="arKpis.overdue > 0" type="danger" :value="receivables.filter(r=>r.status==='OVERDUE').length" style="margin-left:4px" />
        </template>

        <!-- KPI -->
        <div class="ar-kpis">
          <div class="ar-kpi">
            <div class="ar-kpi-val">¥{{ (arKpis.total/10000).toFixed(0) }}万</div>
            <div class="ar-kpi-lbl">应收总额</div>
          </div>
          <div class="ar-kpi" style="color:#10b981">
            <div class="ar-kpi-val">¥{{ (arKpis.paid/10000).toFixed(0) }}万</div>
            <div class="ar-kpi-lbl">已收款</div>
          </div>
          <div class="ar-kpi" style="color:#f59e0b">
            <div class="ar-kpi-val">¥{{ (arKpis.pending/10000).toFixed(0) }}万</div>
            <div class="ar-kpi-lbl">待收款</div>
          </div>
          <div class="ar-kpi" style="color:#ef4444">
            <div class="ar-kpi-val">¥{{ (arKpis.overdue/10000).toFixed(0) }}万</div>
            <div class="ar-kpi-lbl">逾期未收</div>
          </div>
          <div class="ar-kpi-btn">
            <el-button size="small" plain @click="router.push('/billing/settlement')">← 结算单</el-button>
          </div>
        </div>

        <el-alert
          v-if="arKpis.overdue > 0"
          type="error" :closable="false" show-icon style="margin-bottom:12px"
          title="存在逾期应收款，请尽快催收或协商付款计划"
        />

        <el-table :data="receivables" stripe size="small">
          <el-table-column prop="invoiceNo" label="发票号" width="120" />
          <el-table-column prop="customer" label="客户" width="110" />
          <el-table-column label="应收金额" width="120">
            <template #default="{ row }">¥ {{ row.amount.toLocaleString() }}</template>
          </el-table-column>
          <el-table-column label="已收" width="110">
            <template #default="{ row }">
              <span :style="{ color: row.paidAmt > 0 ? '#10b981' : '#94a3b8' }">
                ¥ {{ row.paidAmt.toLocaleString() }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="待收余额" width="120">
            <template #default="{ row }">
              <span :style="{ color: row.balance > 0 ? '#ef4444' : '#10b981', fontWeight: row.balance > 0 ? '600' : 'normal' }">
                ¥ {{ row.balance.toLocaleString() }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="dueDate" label="到期日" width="110" />
          <el-table-column label="账期（天）" width="95">
            <template #default="{ row }">
              <span :style="{ color: row.aging > 30 ? '#ef4444' : row.aging > 15 ? '#f59e0b' : '#64748b' }">
                {{ row.aging }}天
              </span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag :type="arStatusInfo(row.status).type" size="small">
                {{ arStatusInfo(row.status).label }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="200">
            <template #default="{ row }">
              <el-button
                v-if="row.status !== 'PAID'"
                type="success" size="small"
                @click="handleConfirmPayment(row)"
              >确认收款</el-button>
              <el-button
                v-if="['UNPAID','PARTIAL','OVERDUE'].includes(row.status)"
                type="warning" size="small" plain
                @click="handleUrge(row)"
              >催款</el-button>
              <el-button
                size="small" plain
                @click="router.push('/billing/settlement')"
              >结算单</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- ③ 银行对账 -->
      <el-tab-pane name="bank-reconcile">
        <template #label>
          银行对账
          <el-badge v-if="unmatched.length > 0" type="warning" :value="unmatched.length" style="margin-left:4px" />
        </template>

        <el-alert
          v-if="unmatched.length > 0"
          type="warning" :closable="false" show-icon style="margin-bottom:12px"
          :title="`共 ${unmatched.length} 条银行流水待核销`"
        />

        <div class="table-header" style="margin-bottom:10px">
          <span class="table-title">银行流水对账</span>
          <div style="display:flex;gap:8px">
            <el-button size="small" plain>导入银行流水</el-button>
            <el-button type="primary" size="small">批量自动核销</el-button>
          </div>
        </div>

        <el-table :data="bankStatements" stripe size="small">
          <el-table-column prop="date" label="交易日期" width="110" />
          <el-table-column prop="bank" label="银行" width="100" />
          <el-table-column prop="desc" label="交易摘要" />
          <el-table-column label="到账金额" width="130">
            <template #default="{ row }">
              <span style="color:#10b981;font-weight:600">¥ {{ row.amount.toLocaleString() }}</span>
            </template>
          </el-table-column>
          <el-table-column label="匹配发票" width="120">
            <template #default="{ row }">
              <span :style="{ color: row.matchNo ? '#0ea5e9' : '#94a3b8' }">
                {{ row.matchNo || '—' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="核销状态" width="100">
            <template #default="{ row }">
              <el-tag :type="bsStatusInfo(row.matchStatus).type" size="small">
                {{ bsStatusInfo(row.matchStatus).label }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150">
            <template #default="{ row }">
              <el-button
                v-if="row.matchStatus !== 'MATCHED'"
                type="primary" size="small"
                @click="handleMatch(row)"
              >手动核销</el-button>
              <el-button
                v-if="row.matchStatus === 'MATCHED'"
                size="small" plain disabled
              >已核销</el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="bank-summary">
          <span>共 {{ bankStatements.length }} 条流水</span>
          <span>已核销：{{ bankStatements.filter(b=>b.matchStatus==='MATCHED').length }} 条</span>
          <span style="color:#f59e0b">待处理：{{ unmatched.length }} 条</span>
          <span>合计到账：¥ {{ bankStatements.reduce((s,b)=>s+b.amount,0).toLocaleString() }}</span>
        </div>
      </el-tab-pane>

    </el-tabs>
  </div>
</template>

<style scoped>
.page { padding: 2px; }

/* 系统对接卡片 */
.sys-cards { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 14px; }
.sys-card { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); border: 1px solid #ebeef5; }
.sys-card.error { border-color: #fca5a5; background: #fff8f8; }
.sc-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.sc-name { font-size: 13px; font-weight: 600; color: #303133; }
.sc-indicator { font-size: 11px; padding: 2px 8px; border-radius: 10px; color: #fff; }
.sc-version { font-size: 11px; color: #909399; margin-bottom: 6px; }
.sc-stats { font-size: 12px; color: #606266; margin-bottom: 2px; display: flex; gap: 8px; }
.sc-fail { color: #ef4444; }
.sc-time { font-size: 11px; color: #c0c4cc; }

/* 应收账款 KPI */
.ar-kpis { display: flex; gap: 12px; align-items: stretch; margin-bottom: 14px; }
.ar-kpi { background: #fff; border-radius: 8px; padding: 14px 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); text-align: center; }
.ar-kpi-val { font-size: 22px; font-weight: 700; }
.ar-kpi-lbl { font-size: 11px; color: #64748b; margin-top: 4px; }
.ar-kpi-btn { display: flex; align-items: center; margin-left: auto; }

/* 银行对账汇总 */
.bank-summary { display: flex; gap: 24px; margin-top: 12px; padding: 10px 14px; background: #f8fafc; border-radius: 6px; font-size: 13px; color: #64748b; }

.table-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.table-header { display: flex; align-items: center; justify-content: space-between; }
.table-title { font-size: 15px; font-weight: 600; color: #303133; }
</style>

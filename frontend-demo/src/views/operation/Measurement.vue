<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { demoMeasurements } from '@/demo/store'

const router = useRouter()
const route = useRoute()
const showBillingHint = ref(false)
const queryWorkOrderNo = ref('')

function syncQuery() {
  queryWorkOrderNo.value = route.query.workOrderNo ? String(route.query.workOrderNo) : ''
}

watch(() => route.query, syncQuery, { immediate: true, deep: true })

const displayed = computed(() => {
  if (!queryWorkOrderNo.value) return demoMeasurements.value
  return demoMeasurements.value.filter(m => m.workOrderNo === queryWorkOrderNo.value)
})

const totalNet = computed(() => displayed.value.reduce((s, r) => s + r.netTon, 0).toFixed(2))
const settledCount = computed(() => displayed.value.filter(m => m.settlementFlag).length)
const exceptionCount = computed(() => displayed.value.filter(m => m.status === 'EXCEPTION').length)

function handleSettle(row: typeof demoMeasurements.value[0]) {
  row.settlementFlag = true
  showBillingHint.value = true
  ElMessage.success(`${row.no} 已标记结算，可前往自动计费生成账单`)
}

function handleFix(row: typeof demoMeasurements.value[0]) {
  ElMessage.warning(`${row.no} 已发起异常复核`)
}
</script>

<template>
  <div class="page">
    <el-alert
      v-if="queryWorkOrderNo"
      type="info"
      :closable="true"
      show-icon
      style="margin-bottom:12px"
    >
      <template #title>
        已筛选工单：{{ queryWorkOrderNo }}
        <el-button link type="primary" size="small" @click="router.push('/operation/measurement')">查看全部</el-button>
      </template>
    </el-alert>

    <el-alert
      v-if="showBillingHint"
      title="计量数据已生成结算标记"
      type="success"
      :closable="true"
      show-icon
      style="margin-bottom:12px"
      @close="showBillingHint = false"
    >
      <template #default>
        计量数据已就绪，
        <el-button type="success" size="small" link @click="router.push('/billing/auto-charge')">
          前往自动计费生成账单 →
        </el-button>
      </template>
    </el-alert>

    <div class="summary-bar">
      <div class="sb-item">
        <div class="sb-num">{{ displayed.length }}</div>
        <div class="sb-lbl">计量记录</div>
      </div>
      <div class="sb-item">
        <div class="sb-num">{{ totalNet }}</div>
        <div class="sb-lbl">合计净重(吨)</div>
      </div>
      <div class="sb-item" style="color:#10b981">
        <div class="sb-num">{{ settledCount }}</div>
        <div class="sb-lbl">已结算标记</div>
      </div>
      <div class="sb-item" style="color:#ef4444">
        <div class="sb-num">{{ exceptionCount }}</div>
        <div class="sb-lbl">异常</div>
      </div>
    </div>

    <div class="table-card">
      <el-table :data="displayed" stripe size="small">
        <el-table-column prop="no" label="计量单号" width="140" />
        <el-table-column prop="workOrderNo" label="工单号" width="150" />
        <el-table-column prop="customer" label="客户" width="100" />
        <el-table-column prop="cargoType" label="货种" width="80" />
        <el-table-column label="净重(吨)" width="90">
          <template #default="{ row }">{{ row.netTon }}</template>
        </el-table-column>
        <el-table-column label="结算标记" width="90">
          <template #default="{ row }">
            <el-tag :type="row.settlementFlag ? 'success' : 'info'" size="small">
              {{ row.settlementFlag ? '已标记' : '未标记' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 'EXCEPTION' ? 'danger' : 'success'" size="small">
              {{ row.status === 'EXCEPTION' ? '异常' : '正常' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180">
          <template #default="{ row }">
            <el-button v-if="!row.settlementFlag && row.status === 'NORMAL'" type="success" size="small" @click="handleSettle(row)">标记结算</el-button>
            <el-button v-if="row.status === 'EXCEPTION'" type="warning" size="small" @click="handleFix(row)">复核</el-button>
            <el-button size="small" plain @click="router.push('/billing/auto-charge')">计费 →</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.summary-bar { display: flex; gap: 16px; margin-bottom: 14px; }
.sb-item { background: #fff; border-radius: 8px; padding: 14px 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); text-align: center; min-width: 100px; }
.sb-num { font-size: 22px; font-weight: 700; }
.sb-lbl { font-size: 12px; color: #909399; margin-top: 4px; }
.table-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
</style>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import CargoBizLinks from '@/components/CargoBizLinks.vue'

const activeTab = ref('sites')

const kpis = ref([
  { label: '总场地面积', value: '48,600', unit: '㎡', color: '#0ea5e9' },
  { label: '已租用面积', value: '32,400', unit: '㎡', color: '#10b981' },
  { label: '出租率', value: '66.7', unit: '%', color: '#f59e0b' },
  { label: '在租合同', value: 12, unit: '份', color: '#6366f1' },
  { label: '本月收入', value: '168.5', unit: '万元', color: '#14b8a6' },
  { label: '即将到期', value: 3, unit: '份', color: '#ef4444' },
])

const sites = ref([
  { id: 'S001', name: '临港工业区A地块', area: 8000, type: '露天堆场', tenant: '华联货运', startDate: '2024-01-01', endDate: '2024-12-31', rentPerMonth: 12, status: '租用中', daysLeft: 215 },
  { id: 'S002', name: '西堆场B区', area: 5000, type: '露天堆场', tenant: '---', startDate: '---', endDate: '---', rentPerMonth: 0, status: '空闲', daysLeft: 0 },
  { id: 'S003', name: '南库C区', area: 3600, type: '封闭仓库', tenant: '绿色物流', startDate: '2024-03-01', endDate: '2024-06-30', rentPerMonth: 18, status: '即将到期', daysLeft: 10 },
  { id: 'S004', name: '东侧D地块', area: 12000, type: '特种货场', tenant: '能源物资公司', startDate: '2024-02-15', endDate: '2025-02-14', rentPerMonth: 20, status: '租用中', daysLeft: 270 },
  { id: 'S005', name: '综合仓储E区', area: 4200, type: '封闭仓库', tenant: '海外进出口', startDate: '2024-04-01', endDate: '2024-09-30', rentPerMonth: 22, status: '租用中', daysLeft: 132 },
  { id: 'S006', name: '临时堆场F区', area: 6000, type: '临时堆场', tenant: '市政公司', startDate: '2024-05-01', endDate: '2024-05-31', rentPerMonth: 8, status: '即将到期', daysLeft: 6 },
  { id: 'S007', name: '化工专用G区', area: 9800, type: '危化品场地', tenant: '---', startDate: '---', endDate: '---', rentPerMonth: 0, status: '空闲', daysLeft: 0 },
])

const contracts = ref([
  { id: 'RC001', site: '临港工业区A地块', tenant: '华联货运', area: 8000, totalValue: 144, startDate: '2024-01-01', endDate: '2024-12-31', payStatus: '已付', nextBillDate: '2024-06-01' },
  { id: 'RC002', site: '东侧D地块', tenant: '能源物资公司', area: 12000, totalValue: 240, startDate: '2024-02-15', endDate: '2025-02-14', payStatus: '已付', nextBillDate: '2024-06-15' },
  { id: 'RC003', site: '南库C区', tenant: '绿色物流', area: 3600, totalValue: 72, startDate: '2024-03-01', endDate: '2024-06-30', payStatus: '待付', nextBillDate: '2024-06-01' },
  { id: 'RC004', site: '综合仓储E区', tenant: '海外进出口', area: 4200, totalValue: 132, startDate: '2024-04-01', endDate: '2024-09-30', payStatus: '已付', nextBillDate: '2024-06-01' },
  { id: 'RC005', site: '临时堆场F区', tenant: '市政公司', area: 6000, totalValue: 8, startDate: '2024-05-01', endDate: '2024-05-31', payStatus: '已付', nextBillDate: '---' },
])

function handleRenew(row: typeof contracts.value[0]) {
  ElMessage.success(`已发起 ${row.tenant} 场地续租流程`)
}
</script>

<template>
  <div class="page">
    <CargoBizLinks biz-type="TRANSIT" title="场地租赁" />
    <div class="kpi-row">
      <div v-for="k in kpis" :key="k.label" class="kpi-card">
        <div class="kpi-val" :style="{ color: k.color }">{{ k.value }}<span class="kpi-unit">{{ k.unit }}</span></div>
        <div class="kpi-lbl">{{ k.label }}</div>
      </div>
    </div>

    <div class="content-card">
      <el-tabs v-model="activeTab">
        <el-tab-pane label="场地总览" name="sites">
          <div class="site-grid">
            <div
              v-for="s in sites"
              :key="s.id"
              class="site-card"
              :class="s.status === '空闲' ? 'free' : s.status === '即将到期' ? 'expiring' : 'rented'"
            >
              <div class="sc-top">
                <span class="sc-name">{{ s.name }}</span>
                <el-tag
                  :type="s.status === '空闲' ? 'info' : s.status === '即将到期' ? 'warning' : 'success'"
                  size="small"
                >{{ s.status }}</el-tag>
              </div>
              <div class="sc-area">{{ s.area.toLocaleString() }} ㎡ · {{ s.type }}</div>
              <template v-if="s.status !== '空闲'">
                <div class="sc-tenant">{{ s.tenant }}</div>
                <div class="sc-dates">{{ s.startDate }} ~ {{ s.endDate }}</div>
                <div class="sc-days" :style="{ color: s.daysLeft <= 10 ? '#ef4444' : '#10b981' }">
                  {{ s.daysLeft <= 10 ? `⚠ 剩余${s.daysLeft}天` : `剩余${s.daysLeft}天` }}
                </div>
              </template>
              <div v-else class="sc-free">可租用 · {{ (s.area * 8 / 10000).toFixed(1) }} 万元/月</div>
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane label="租约合同" name="contracts">
          <el-table :data="contracts" stripe>
            <el-table-column prop="id" label="合同号" width="90" />
            <el-table-column prop="site" label="场地名称" width="150" />
            <el-table-column prop="tenant" label="租户" width="110" />
            <el-table-column prop="area" label="面积(㎡)" width="90">
              <template #default="{ row }">{{ row.area.toLocaleString() }}</template>
            </el-table-column>
            <el-table-column prop="totalValue" label="合同总额(万)" width="110" />
            <el-table-column prop="startDate" label="开始日期" width="110" />
            <el-table-column prop="endDate" label="结束日期" width="110" />
            <el-table-column label="缴费状态" width="90">
              <template #default="{ row }">
                <el-tag :type="row.payStatus === '已付' ? 'success' : 'warning'" size="small">{{ row.payStatus }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="nextBillDate" label="下次账单" width="110" />
            <el-table-column label="操作" width="120">
              <template #default="{ row }">
                <el-button link type="primary" size="small">查看</el-button>
                <el-button link type="warning" size="small" @click="handleRenew(row)">续租</el-button>
              </template>
            </el-table-column>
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
.content-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.site-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.site-card { border-radius: 8px; padding: 12px; border: 1.5px solid #ebeef5; }
.site-card.free { border-color: #d1d5db; background: #f9fafb; }
.site-card.rented { border-color: #bbf7d0; background: #f0fdf4; }
.site-card.expiring { border-color: #fde68a; background: #fffbeb; }
.sc-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 5px; gap: 6px; }
.sc-name { font-size: 13px; font-weight: 600; color: #303133; line-height: 1.3; }
.sc-area { font-size: 12px; color: #606266; margin-bottom: 4px; }
.sc-tenant { font-size: 13px; color: #0ea5e9; font-weight: 500; margin-bottom: 3px; }
.sc-dates { font-size: 11px; color: #909399; margin-bottom: 3px; }
.sc-days { font-size: 12px; font-weight: 500; }
.sc-free { font-size: 12px; color: #94a3b8; margin-top: 8px; }
</style>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { demoFreightRates } from '@/demo/store'

const router = useRouter()

const tabs = ref('loading')

const loadingRates = demoFreightRates.flatMap(r => [
  { cargoType: r.cargoKeys[0], unit: r.unit, normal: r.normal, vip: r.vip, overnight: Math.round(r.normal * 1.1), minCharge: 3000, status: 'ACTIVE' },
])

const storageRates = [
  { cargoType: '动力煤', unit: '元/吨·月', rate7: 0, rate30: 12, rateOver30: 18, status: 'ACTIVE' },
  { cargoType: '铁矿石', unit: '元/吨·月', rate7: 0, rate30: 14, rateOver30: 20, status: 'ACTIVE' },
  { cargoType: '大豆', unit: '元/吨·月', rate7: 0, rate30: 16, rateOver30: 24, status: 'ACTIVE' },
]

const shipFees = [
  { feeItem: '引航费', unit: '元/次', basis: '船舶总吨', amount: 0.85, minCharge: 800 },
  { feeItem: '拖轮费', unit: '元/次', basis: '拖轮时数', amount: 3200, minCharge: 3200 },
  { feeItem: '系缆费', unit: '元/次', basis: '固定', amount: 1200, minCharge: 1200 },
  { feeItem: '锚地使用费', unit: '元/天', basis: '锚泊天数', amount: 2800, minCharge: 2800 },
  { feeItem: '港务费', unit: '元/次', basis: '船舶总吨', amount: 0.35, minCharge: 500 },
  { feeItem: '滞港费', unit: '元/天·米', basis: '占泊天数×泊位长度', amount: 45, minCharge: 0 },
]
</script>

<template>
  <div class="page">
    <el-alert type="info" :closable="false" show-icon style="margin-bottom:12px">
      <template #title>
        费率与自动计费联动：计费时按货种匹配下表单价（VIP 客户适用优惠价）。
        <el-button link type="primary" size="small" @click="router.push('/billing/auto-charge')">前往自动计费 →</el-button>
      </template>
    </el-alert>
    <div class="table-card">
      <el-tabs v-model="tabs">
        <el-tab-pane label="装卸费率" name="loading">
          <el-table :data="loadingRates" stripe size="small">
            <el-table-column prop="cargoType" label="货种" width="120" />
            <el-table-column prop="unit" label="单位" width="80" />
            <el-table-column label="普通客户" width="110">
              <template #default="{ row }">
                <span class="rate-num">{{ row.normal }}</span>
              </template>
            </el-table-column>
            <el-table-column label="VIP客户" width="110">
              <template #default="{ row }">
                <span class="rate-num vip">{{ row.vip }}</span>
              </template>
            </el-table-column>
            <el-table-column label="夜间附加" width="110">
              <template #default="{ row }">
                <span class="rate-num night">{{ row.overnight }}</span>
              </template>
            </el-table-column>
            <el-table-column label="最低收费(元)" prop="minCharge" width="110" />
            <el-table-column label="状态" width="80">
              <template #default="{ row }">
                <el-tag type="success" size="small">{{ row.status === 'ACTIVE' ? '有效' : '失效' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="80">
              <template>
                <el-button size="small" plain>编辑</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="仓储费率" name="storage">
          <el-table :data="storageRates" stripe size="small">
            <el-table-column prop="cargoType" label="货种" width="120" />
            <el-table-column prop="unit" label="单位" width="100" />
            <el-table-column label="7天内免费" width="110">
              <template #default="{ row }">
                <el-tag type="success" size="small">{{ row.rate7 === 0 ? '免费' : row.rate7 }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="8~30天" width="110">
              <template #default="{ row }">
                <span class="rate-num">{{ row.rate30 }}</span>
              </template>
            </el-table-column>
            <el-table-column label="30天以上" width="110">
              <template #default="{ row }">
                <span class="rate-num night">{{ row.rateOver30 }}</span>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="船舶港杂费" name="ship">
          <el-table :data="shipFees" stripe size="small">
            <el-table-column prop="feeItem" label="费用项" width="120" />
            <el-table-column prop="unit" label="单位" width="120" />
            <el-table-column prop="basis" label="计费基础" />
            <el-table-column label="费率/金额" width="110">
              <template #default="{ row }">
                <span class="rate-num">{{ row.amount }}</span>
              </template>
            </el-table-column>
            <el-table-column label="最低收费(元)" prop="minCharge" width="120">
              <template #default="{ row }">
                <span>{{ row.minCharge === 0 ? '无' : row.minCharge }}</span>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.table-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.rate-num { font-weight: 600; color: #0ea5e9; }
.rate-num.vip { color: #10b981; }
.rate-num.night { color: #f59e0b; }
</style>

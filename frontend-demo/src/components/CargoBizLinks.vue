<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ordersByBizType, workOrderPath, type BizType } from '@/demo/store'

const props = defineProps<{
  bizType: BizType
  title: string
}>()

const router = useRouter()

const relatedOrders = computed(() => ordersByBizType(props.bizType).filter(o => o.stage < 8).slice(0, 3))

function goPlan() {
  router.push('/dispatch/plan')
}

function goOrder(order: ReturnType<typeof ordersByBizType>[0]) {
  router.push(workOrderPath(order.workOrderNo, order.shipName))
}
</script>

<template>
  <div class="cargo-links">
    <span class="cl-title">{{ title }} · 业务闭环</span>
    <el-button size="small" type="primary" plain @click="goPlan">今日调度计划</el-button>
    <el-button size="small" plain @click="router.push('/cockpit/kanban')">业务看板</el-button>
    <el-button size="small" plain @click="router.push('/cost/analysis')">成本分析</el-button>
    <template v-if="relatedOrders.length">
      <span class="cl-div">在途：</span>
      <el-button
        v-for="o in relatedOrders"
        :key="o.id"
        size="small"
        link
        type="primary"
        @click="goOrder(o)"
      >{{ o.shipName }}</el-button>
    </template>
    <span v-else class="cl-hint">暂无在途单据，可从看板推进演示</span>
  </div>
</template>

<style scoped>
.cargo-links {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 14px;
  margin-bottom: 12px;
  background: linear-gradient(90deg, #f0f9ff, #fff);
  border: 1px solid #bae6fd;
  border-radius: 8px;
  font-size: 13px;
}
.cl-title { font-weight: 600; color: #0c4a6e; margin-right: 4px; }
.cl-div { color: #64748b; font-size: 12px; }
.cl-hint { font-size: 12px; color: #94a3b8; }
</style>

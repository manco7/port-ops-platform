<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { demoOrders, advanceDemoOrder, kanbanOrdersView } from '@/demo/store'

const router = useRouter()

type KanbanCard = (typeof kanbanOrdersView.value)[0]

const stages = [
  { label: '预报申报', color: '#6366f1', bg: 'rgba(99,102,241,0.08)', dot: '#6366f1' },
  { label: '外锚等候', color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', dot: '#f59e0b' },
  { label: '靠泊作业', color: '#0ea5e9', bg: 'rgba(14,165,233,0.08)', dot: '#0ea5e9' },
  { label: '装卸进行', color: '#10b981', bg: 'rgba(16,185,129,0.08)', dot: '#10b981' },
  { label: '计量确认', color: '#14b8a6', bg: 'rgba(20,184,166,0.08)', dot: '#14b8a6' },
  { label: '待计费',   color: '#f97316', bg: 'rgba(249,115,22,0.08)', dot: '#f97316' },
  { label: '结算中',   color: '#a855f7', bg: 'rgba(168,85,247,0.08)', dot: '#a855f7' },
  { label: '成本毛利', color: '#ec4899', bg: 'rgba(236,72,153,0.08)', dot: '#ec4899' },
  { label: '已完结',   color: '#64748b', bg: 'rgba(100,116,139,0.06)', dot: '#64748b' },
]

const cards = kanbanOrdersView

function stageCards(stage: number) {
  return cards.value.filter(c => c.stage === stage)
}

const totalActive = computed(() => demoOrders.value.filter(c => c.stage < 8).length)
const urgentCount = computed(() => demoOrders.value.filter(c => c.urgency === 'urgent').length)
const warningCount = computed(() => demoOrders.value.filter(c => c.urgency === 'warning').length)
const totalTon = computed(() => demoOrders.value.filter(c => c.stage >= 2 && c.stage <= 5).reduce((s, c) => s + c.cargoTon, 0))

const urgencyColor: Record<string, string> = { normal: '#10b981', warning: '#f59e0b', urgent: '#ef4444' }
const urgencyLabel: Record<string, string> = { normal: '正常', warning: '关注', urgent: '紧急' }

function formatHours(h: number) {
  if (h < 1) return `${Math.round(h * 60)}分钟`
  if (h < 24) return `${h.toFixed(1)}小时`
  return `${(h / 24).toFixed(1)}天`
}

function navigate(path: string) {
  router.push(path)
}

function advanceStage(card: KanbanCard) {
  const order = advanceDemoOrder(card.id)
  if (!order) {
    ElMessage.info('已是最终阶段')
    return
  }
  const hints: string[] = [`${card.shipName} →【${stages[order.stage].label}】`]
  const o = demoOrders.value.find(x => x.id === card.id)
  if (o?.workOrderNo && order.stage >= 3) hints.push(`工单 ${o.workOrderNo} 已同步`)
  if (order.stage >= 5) hints.push('计量/计费已更新')
  if (order.stage >= 6) hints.push(`结算单（${o?.customer}）已就绪`)
  if (order.stage >= 7) hints.push('成本毛利已归集，可进成本分析')
  ElMessage.success(hints.join('；'))
}
</script>

<template>
  <div class="kanban-page">

    <!-- 顶部汇总 -->
    <div class="kpi-strip">
      <div class="ks-item">
        <span class="ks-val">{{ totalActive }}</span>
        <span class="ks-lbl">在途业务笔数</span>
      </div>
      <div class="ks-div"></div>
      <div class="ks-item" v-for="(st, si) in stages" :key="si">
        <span class="ks-dot" :style="{ background: st.color }"></span>
        <span class="ks-num" :style="{ color: st.color }">{{ stageCards(si).length }}</span>
        <span class="ks-lbl">{{ st.label }}</span>
      </div>
      <div class="ks-div"></div>
      <div class="ks-item" style="color:#f59e0b">
        <span class="ks-val" style="color:#f59e0b">{{ warningCount }}</span>
        <span class="ks-lbl">需关注</span>
      </div>
      <div class="ks-item" style="color:#ef4444">
        <span class="ks-val" style="color:#ef4444">{{ urgentCount }}</span>
        <span class="ks-lbl">紧急</span>
      </div>
      <div class="ks-div"></div>
      <div class="ks-item">
        <span class="ks-val" style="color:#0ea5e9">{{ (totalTon / 10000).toFixed(1) }}<span class="ks-unit">万吨</span></span>
        <span class="ks-lbl">在作业货量</span>
      </div>
    </div>

    <!-- 演示流程说明 -->
    <div class="flow-hint">
      <span class="fh-label">演示动线（9 阶段，含成本毛利）：</span>
      <span
        v-for="(st, si) in stages"
        :key="si"
        class="fh-step"
        :style="{ color: st.color, borderColor: st.color + '50' }"
      >{{ st.label }}</span>
      <span class="fh-arrow" v-for="i in 8" :key="'a'+i">›</span>
    </div>

    <!-- Kanban 列 -->
    <div class="kanban-board">
      <div
        v-for="(st, si) in stages"
        :key="si"
        class="kanban-col"
      >
        <!-- 列头 -->
        <div class="col-header" :style="{ borderTopColor: st.color }">
          <span class="ch-label" :style="{ color: st.color }">{{ st.label }}</span>
          <span class="ch-badge" :style="{ background: st.color + '20', color: st.color }">{{ stageCards(si).length }}</span>
        </div>

        <!-- 卡片列表 -->
        <div class="card-list">
          <div
            v-for="card in stageCards(si)"
            :key="card.id"
            class="biz-card"
            :class="'urg-' + card.urgency"
          >
            <!-- 紧急度指示条 -->
            <div class="card-urgency-bar" :style="{ background: urgencyColor[card.urgency] }"></div>

            <!-- 卡片头 -->
            <div class="card-head">
              <span class="card-flag">{{ card.flag }}</span>
              <span class="card-ship">{{ card.shipName }}</span>
              <el-tag
                :style="{
                  background: urgencyColor[card.urgency] + '18',
                  color: urgencyColor[card.urgency],
                  borderColor: 'transparent',
                  fontSize: '10px',
                  height: '18px',
                  padding: '0 5px',
                }"
                size="small"
              >{{ urgencyLabel[card.urgency] }}</el-tag>
            </div>

            <!-- 订单编号 -->
            <div class="card-no">{{ card.orderNo }}</div>

            <!-- 货物信息 -->
            <div class="card-cargo">
              <span class="cargo-tag">{{ card.cargo }}</span>
              <span class="cargo-ton">{{ (card.cargoTon / 10000).toFixed(1) }}万吨</span>
            </div>

            <!-- 客户 -->
            <div class="card-customer">
              <el-icon style="font-size:11px;color:#94a3b8"><User /></el-icon>
              {{ card.customer }}
            </div>

            <!-- 在本阶段时长 -->
            <div class="card-time">
              <el-icon style="font-size:10px;color:#94a3b8"><Clock /></el-icon>
              <span :style="{ color: card.stageHours > 24 ? '#f59e0b' : '#64748b' }">
                停留 {{ formatHours(card.stageHours) }}
              </span>
            </div>

            <!-- 操作按钮 -->
            <div v-if="card.links.length" class="card-actions">
              <el-button
                v-for="lk in card.links"
                :key="lk.label"
                :type="(lk.btnType as any) || 'default'"
                size="small"
                style="font-size:11px;height:24px;padding:0 8px"
                @click="navigate(lk.path)"
              >{{ lk.label }}</el-button>
            </div>

            <!-- 推进按钮（已完结除外） -->
            <div v-if="si < 8" class="card-advance">
              <el-button
                size="small"
                text
                style="font-size:10px;color:#94a3b8;padding:0"
                @click="advanceStage(card)"
              >推进下一阶段 ›</el-button>
            </div>
          </div>

          <!-- 空列占位 -->
          <div v-if="!stageCards(si).length" class="empty-col">
            <span style="color:#94a3b8;font-size:12px">暂无业务</span>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<style scoped>
.kanban-page {
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 100%;
  background: #f4f6f8;
}

/* KPI 条 */
.kpi-strip {
  display: flex;
  align-items: center;
  gap: 4px;
  background: #fff;
  border-radius: 10px;
  padding: 10px 16px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.07);
  flex-wrap: wrap;
}
.ks-item {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 0 8px;
}
.ks-val  { font-size: 22px; font-weight: 700; color: #1e293b; line-height: 1; }
.ks-unit { font-size: 12px; font-weight: 400; color: #64748b; margin-left: 2px; }
.ks-lbl  { font-size: 11px; color: #64748b; }
.ks-dot  { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.ks-num  { font-size: 16px; font-weight: 700; line-height: 1; }
.ks-div  { width: 1px; height: 28px; background: #e2e8f0; margin: 0 6px; }

/* 流程提示 */
.flow-hint {
  display: flex;
  align-items: center;
  gap: 4px;
  background: #fff;
  border-radius: 8px;
  padding: 8px 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
  flex-wrap: wrap;
}
.fh-label { font-size: 11px; color: #94a3b8; font-weight: 600; margin-right: 4px; }
.fh-step {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 4px;
  border: 1px solid;
  cursor: default;
}
.fh-arrow { color: #cbd5e1; font-size: 14px; margin: 0 -2px; }

/* Kanban 板 */
.kanban-board {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  flex: 1;
  padding-bottom: 6px;
}
.kanban-col {
  flex: 0 0 200px;
  min-width: 200px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* 列头 */
.col-header {
  background: #fff;
  border-radius: 8px;
  padding: 10px 12px;
  border-top: 3px solid;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ch-label { font-size: 13px; font-weight: 600; }
.ch-badge {
  font-size: 12px;
  font-weight: 700;
  padding: 0 7px;
  border-radius: 10px;
  min-width: 22px;
  text-align: center;
}

/* 卡片列表 */
.card-list { display: flex; flex-direction: column; gap: 8px; }

/* 业务卡片 */
.biz-card {
  background: #fff;
  border-radius: 8px;
  padding: 10px 10px 8px 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.07);
  border-left: 3px solid transparent;
  position: relative;
  overflow: hidden;
  transition: box-shadow 0.15s;
}
.biz-card:hover { box-shadow: 0 3px 8px rgba(0,0,0,0.12); }
.urg-warning { border-left-color: #f59e0b; }
.urg-urgent  { border-left-color: #ef4444; background: #fff9f9; }
.urg-normal  { border-left-color: #e2e8f0; }

.card-urgency-bar { display: none; }

.card-head {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 4px;
}
.card-flag { font-size: 13px; }
.card-ship { font-size: 13px; font-weight: 700; color: #1e293b; flex: 1; }
.card-no   { font-size: 10px; color: #94a3b8; margin-bottom: 6px; font-family: monospace; }

.card-cargo {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}
.cargo-tag {
  font-size: 11px;
  background: #f1f5f9;
  color: #475569;
  padding: 1px 6px;
  border-radius: 4px;
}
.cargo-ton { font-size: 11px; color: #0ea5e9; font-weight: 600; }

.card-customer {
  font-size: 11px;
  color: #64748b;
  margin-bottom: 3px;
  display: flex;
  align-items: center;
  gap: 4px;
}
.card-time {
  font-size: 10px;
  color: #94a3b8;
  margin-bottom: 7px;
  display: flex;
  align-items: center;
  gap: 3px;
}

.card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 4px;
}

.card-advance {
  text-align: right;
  margin-top: 2px;
}

.empty-col {
  background: #fff;
  border-radius: 8px;
  padding: 24px 12px;
  text-align: center;
  border: 1px dashed #e2e8f0;
}
</style>

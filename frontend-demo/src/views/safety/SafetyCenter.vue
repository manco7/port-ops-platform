<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { ElMessage, ElMessageBox } from 'element-plus'
import { demoAlarms, demoUnhandledAlarmCount, demoWorkOrders } from '@/demo/store'

const router = useRouter()
const pausedWorkOrders = computed(() => demoWorkOrders.value.filter(w => w.status === 'PAUSED'))

const activeTab = ref('dashboard')
const riskRef = ref<HTMLDivElement>()
let riskChart: echarts.ECharts | null = null

// 安全KPI
const kpis = ref([
  { label: '本月安全工时', value: '186,420', unit: '小时', color: '#10b981' },
  { label: '未闭合隐患', value: 7, unit: '项', color: '#ef4444' },
  { label: '高风险作业', value: 3, unit: '项', color: '#f59e0b' },
  { label: '待审批许可证', value: 4, unit: '张', color: '#6366f1' },
  { label: '本月安全检查', value: 24, unit: '次', color: '#0ea5e9' },
  { label: '安全事故(YTD)', value: 0, unit: '起', color: '#14b8a6' },
])

// 安全检查记录
const inspections = ref([
  { id: 'SI001', area: '1号泊位作业区', checkType: '日常巡检', inspector: '张安全', time: '2024-05-20 08:30', findings: 3, closed: 2, status: '待整改', score: 87 },
  { id: 'SI002', area: '集装箱堆场', checkType: '专项检查', inspector: '李监察', time: '2024-05-20 10:15', findings: 0, closed: 0, status: '合格', score: 98 },
  { id: 'SI003', area: '散货装卸区', checkType: '日常巡检', inspector: '王督查', time: '2024-05-20 14:00', findings: 1, closed: 0, status: '待整改', score: 92 },
  { id: 'SI004', area: '危化品区', checkType: '专项检查', inspector: '赵安全', time: '2024-05-19 16:30', findings: 2, closed: 2, status: '已整改', score: 95 },
  { id: 'SI005', area: '港区道路', checkType: '月度检查', inspector: '孙巡检', time: '2024-05-18 09:00', findings: 5, closed: 5, status: '已整改', score: 82 },
])

// 作业许可证
const permits = ref([
  { id: 'WP001', workType: '动火作业', location: '1号泊位管道', applicant: '维修部', supervisor: '张工长', validFrom: '2024-05-20 09:00', validTo: '2024-05-20 17:00', gas: '0PPM', status: '执行中', risk: '中' },
  { id: 'WP002', workType: '高空作业', location: '装卸机械维修区', applicant: '机务部', supervisor: '李工长', validFrom: '2024-05-20 08:00', validTo: '2024-05-20 12:00', gas: 'N/A', status: '执行中', risk: '高' },
  { id: 'WP003', workType: '受限空间', location: '船舱底舱清洗', applicant: '港区作业队', supervisor: '王主管', validFrom: '2024-05-20 14:00', validTo: '2024-05-20 18:00', gas: '待检测', status: '待审批', risk: '高' },
  { id: 'WP004', workType: '临时用电', location: '2号泊位施工区', applicant: '施工队', supervisor: '赵监管', validFrom: '2024-05-20 07:00', validTo: '2024-05-20 19:00', gas: 'N/A', status: '已关闭', risk: '低' },
])

// 隐患整改
const hazards = ref([
  { id: 'HZ001', location: '1号泊位作业区', description: '安全护栏缺损，存在坠落风险', level: '重大', reportedBy: '张安全', reportDate: '2024-05-20', deadline: '2024-05-22', status: '整改中', responsible: '港区运营部' },
  { id: 'HZ002', location: '集装箱堆场', description: '消防栓被遮挡，无法正常使用', level: '较大', reportedBy: '李监察', reportDate: '2024-05-19', deadline: '2024-05-21', status: '已整改', responsible: '设备维护部' },
  { id: 'HZ003', location: '散货装卸区', description: '防尘喷雾装置故障', level: '一般', reportedBy: '王督查', reportDate: '2024-05-20', deadline: '2024-05-25', status: '待整改', responsible: '环保部门' },
  { id: 'HZ004', location: '配电室', description: '配电柜散热不足，温度偏高', level: '较大', reportedBy: '电气巡检', reportDate: '2024-05-18', deadline: '2024-05-20', status: '超期', responsible: '电气部门' },
])

// 应急预案
const emergencyPlans = ref([
  { id: 'EP001', name: '港区火灾应急预案', type: '火灾事故', lastDrill: '2024-04-15', nextDrill: '2024-07-15', status: '有效', responsible: '安全总监' },
  { id: 'EP002', name: '危化品泄漏应急预案', type: '危化品事故', lastDrill: '2024-03-20', nextDrill: '2024-06-20', status: '有效', responsible: '安全总监' },
  { id: 'EP003', name: '港区洪涝灾害应急预案', type: '自然灾害', lastDrill: '2024-01-10', nextDrill: '2024-07-10', status: '有效', responsible: '运营总监' },
  { id: 'EP004', name: '重大交通事故应急预案', type: '交通事故', lastDrill: '2024-02-28', nextDrill: '2024-08-28', status: '修订中', responsible: '安全总监' },
])

// 风险评估矩阵数据
function initRiskChart() {
  if (!riskRef.value) return
  riskChart = echarts.init(riskRef.value)
  riskChart.setOption({
    tooltip: { formatter: (p: { data: number[] }) => `可能性: ${p.data[0]}, 严重度: ${p.data[1]}, 风险值: ${p.data[0] * p.data[1]}` },
    xAxis: { type: 'value', name: '可能性', min: 0, max: 5, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', name: '严重度', min: 0, max: 5, axisLabel: { fontSize: 11 } },
    visualMap: { min: 1, max: 25, dimension: 2, show: false, inRange: { color: ['#10b981', '#f59e0b', '#ef4444'] } },
    series: [{
      type: 'scatter',
      symbolSize: 28,
      data: [
        [1, 2, 2], [2, 3, 6], [4, 4, 16], [3, 4, 12], [1, 5, 5],
        [2, 2, 4], [3, 3, 9], [4, 3, 12], [2, 4, 8], [1, 1, 1],
      ],
      label: { show: false },
    }],
  })
}

function handlePermitApprove(row: typeof permits.value[0]) {
  ElMessageBox.confirm(`确认审批通过「${row.workType}」作业许可证？`, '审批确认', { type: 'warning' })
    .then(() => { row.status = '执行中'; ElMessage.success('审批通过，已通知申请人') })
    .catch(() => {})
}

function handleEmergencyDrill() {
  ElMessage.success('应急演练通知已发送至相关部门，请查看手机短信')
}

onMounted(() => { initRiskChart(); window.addEventListener('resize', () => riskChart?.resize()) })
onUnmounted(() => riskChart?.dispose())

const hazardLevelConfig: Record<string, { type: 'danger' | 'warning' | 'info' }> = {
  '重大': { type: 'danger' },
  '较大': { type: 'warning' },
  '一般': { type: 'info' },
}
</script>

<template>
  <div class="page">
    <el-alert
      v-if="demoUnhandledAlarmCount || pausedWorkOrders.length"
      type="warning"
      :closable="false"
      show-icon
      style="margin-bottom:12px"
    >
      <template #title>
        视频 AI 待处理 {{ demoUnhandledAlarmCount }} 条
        <span v-if="pausedWorkOrders.length"> · 已联动暂停工单 {{ pausedWorkOrders.length }} 个</span>
        <el-button link type="primary" size="small" @click="router.push('/video/alarms')">告警中心</el-button>
        <el-button v-if="pausedWorkOrders.length" link type="warning" size="small" @click="router.push('/operation/plan')">作业工单</el-button>
      </template>
    </el-alert>

    <!-- KPI -->
    <div class="kpi-row">
      <div v-for="k in kpis" :key="k.label" class="kpi-card">
        <div class="kpi-val" :style="{ color: k.color }">{{ k.value }}<span class="kpi-unit">{{ k.unit }}</span></div>
        <div class="kpi-lbl">{{ k.label }}</div>
      </div>
    </div>

    <el-tabs v-model="activeTab" class="tabs-card">
      <!-- 安全态势大屏 -->
      <el-tab-pane label="安全态势总览" name="dashboard">
        <div class="dash-layout">
          <div class="dash-left">
            <div class="section-title">隐患整改一览</div>
            <div class="hazard-list">
              <div
                v-for="h in hazards"
                :key="h.id"
                class="hazard-item"
                :class="h.status === '超期' ? 'overdue' : h.status === '整改中' ? 'fixing' : h.status === '已整改' ? 'fixed' : 'pending'"
              >
                <div class="hi-top">
                  <el-tag :type="hazardLevelConfig[h.level].type" size="small">{{ h.level }}</el-tag>
                  <span
                    class="hi-status"
                    :style="{ color: h.status === '超期' ? '#ef4444' : h.status === '已整改' ? '#10b981' : '#f59e0b' }"
                  >
                    {{ h.status }}
                  </span>
                </div>
                <div class="hi-desc">{{ h.description }}</div>
                <div class="hi-meta">{{ h.location }} · {{ h.reportDate }} · 责任：{{ h.responsible }}</div>
                <div class="hi-deadline" :style="{ color: h.status === '超期' ? '#ef4444' : '#909399' }">
                  整改期限：{{ h.deadline }}
                </div>
              </div>
            </div>
          </div>

          <div class="dash-mid">
            <div class="section-title">风险评估矩阵</div>
            <div ref="riskRef" style="height: 240px" />
            <div class="risk-legend">
              <span style="color:#10b981">●</span> 低风险 &nbsp;
              <span style="color:#f59e0b">●</span> 中风险 &nbsp;
              <span style="color:#ef4444">●</span> 高风险
            </div>
          </div>

          <div class="dash-right">
            <div class="section-title">正在执行的许可证</div>
            <div class="permit-mini-list">
              <div
                v-for="p in permits.filter(p => p.status === '执行中')"
                :key="p.id"
                class="permit-mini"
                :class="p.risk === '高' ? 'high' : p.risk === '中' ? 'mid' : 'low'"
              >
                <div class="pm-top">
                  <span class="pm-type">{{ p.workType }}</span>
                  <el-tag :type="p.risk === '高' ? 'danger' : p.risk === '中' ? 'warning' : 'success'" size="small">{{ p.risk }}险</el-tag>
                </div>
                <div class="pm-loc">{{ p.location }}</div>
                <div class="pm-time">{{ p.validFrom.split(' ')[1] }} ~ {{ p.validTo.split(' ')[1] }}</div>
                <div class="pm-sup">监管：{{ p.supervisor }}</div>
              </div>
            </div>

            <div class="section-title" style="margin-top: 14px">应急演练</div>
            <el-button type="danger" size="small" @click="handleEmergencyDrill" style="margin-bottom: 10px">
              <el-icon><Bell /></el-icon>
              发起应急演练通知
            </el-button>
            <div class="ep-list">
              <div v-for="ep in emergencyPlans" :key="ep.id" class="ep-item">
                <span class="ep-name">{{ ep.name }}</span>
                <el-tag :type="ep.status === '有效' ? 'success' : 'warning'" size="small">{{ ep.status }}</el-tag>
              </div>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- 安全检查 -->
      <el-tab-pane label="安全检查记录" name="inspection">
        <el-table :data="inspections" stripe>
          <el-table-column prop="id" label="检查单号" width="90" />
          <el-table-column prop="area" label="检查区域" width="150" />
          <el-table-column prop="checkType" label="检查类型" width="100" />
          <el-table-column prop="inspector" label="检查人" width="90" />
          <el-table-column prop="time" label="检查时间" width="145" />
          <el-table-column label="查出隐患" width="90">
            <template #default="{ row }">
              <span :style="{ color: row.findings > 0 ? '#f59e0b' : '#10b981', fontWeight: '600' }">{{ row.findings }}</span> 项
            </template>
          </el-table-column>
          <el-table-column label="已闭合" width="80">
            <template #default="{ row }">
              <span :style="{ color: row.closed === row.findings ? '#10b981' : '#ef4444', fontWeight: '600' }">{{ row.closed }}</span> 项
            </template>
          </el-table-column>
          <el-table-column label="得分" width="80">
            <template #default="{ row }">
              <span :style="{ color: row.score >= 95 ? '#10b981' : row.score >= 85 ? '#f59e0b' : '#ef4444', fontWeight: '700' }">{{ row.score }}</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag :type="row.status === '合格' ? 'success' : row.status === '已整改' ? 'success' : 'warning'" size="small">{{ row.status }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100">
            <template #default>
              <el-button link type="primary" size="small">查看</el-button>
              <el-button link type="warning" size="small">整改</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- 作业许可证 -->
      <el-tab-pane label="作业许可证" name="permits">
        <div style="margin-bottom: 10px">
          <el-button type="primary" size="small">
            <el-icon><Plus /></el-icon>
            申请许可证
          </el-button>
        </div>
        <el-table :data="permits" stripe>
          <el-table-column prop="id" label="证号" width="90" />
          <el-table-column label="作业类型" width="100">
            <template #default="{ row }">
              <el-tag type="warning" size="small">{{ row.workType }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="location" label="作业地点" width="160" />
          <el-table-column prop="applicant" label="申请部门" width="100" />
          <el-table-column prop="supervisor" label="现场监管" width="90" />
          <el-table-column label="有效期" width="190">
            <template #default="{ row }">
              <span style="font-size:12px">{{ row.validFrom }} ~ {{ row.validTo.split(' ')[1] }}</span>
            </template>
          </el-table-column>
          <el-table-column label="风险" width="70">
            <template #default="{ row }">
              <el-tag :type="row.risk === '高' ? 'danger' : row.risk === '中' ? 'warning' : 'success'" size="small">{{ row.risk }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag :type="row.status === '执行中' ? 'primary' : row.status === '已关闭' ? 'success' : row.status === '待审批' ? 'warning' : 'info'" size="small">{{ row.status }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="130">
            <template #default="{ row }">
              <el-button v-if="row.status === '待审批'" link type="success" size="small" @click="handlePermitApprove(row)">审批</el-button>
              <el-button link type="primary" size="small">查看</el-button>
              <el-button v-if="row.status === '执行中'" link type="danger" size="small">关闭</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- 隐患整改 -->
      <el-tab-pane label="隐患整改管理" name="hazards">
        <el-table :data="hazards" stripe row-class-name="table-row">
          <el-table-column prop="id" label="隐患号" width="90" />
          <el-table-column label="危险级别" width="90">
            <template #default="{ row }">
              <el-tag :type="hazardLevelConfig[row.level].type" size="small">{{ row.level }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="location" label="发现位置" width="130" />
          <el-table-column prop="description" label="隐患描述" min-width="180" />
          <el-table-column prop="reportedBy" label="上报人" width="80" />
          <el-table-column prop="reportDate" label="上报日期" width="110" />
          <el-table-column prop="deadline" label="整改期限" width="110">
            <template #default="{ row }">
              <span :style="{ color: row.status === '超期' ? '#ef4444' : '#303133' }">{{ row.deadline }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="responsible" label="责任部门" width="100" />
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag
                :type="row.status === '超期' ? 'danger' : row.status === '已整改' ? 'success' : row.status === '整改中' ? 'primary' : 'warning'"
                size="small"
              >{{ row.status }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100">
            <template #default>
              <el-button link type="primary" size="small">查看</el-button>
              <el-button link type="success" size="small">销项</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- 应急管理 -->
      <el-tab-pane label="应急预案管理" name="emergency">
        <div style="margin-bottom: 10px; display: flex; gap: 10px">
          <el-button type="danger" @click="handleEmergencyDrill">
            <el-icon><Bell /></el-icon>
            启动应急演练
          </el-button>
          <el-button type="primary">新增预案</el-button>
        </div>
        <el-table :data="emergencyPlans" stripe>
          <el-table-column prop="id" label="预案编号" width="90" />
          <el-table-column prop="name" label="预案名称" min-width="200" />
          <el-table-column prop="type" label="事故类型" width="120" />
          <el-table-column prop="lastDrill" label="最近演练" width="120" />
          <el-table-column prop="nextDrill" label="下次演练" width="120" />
          <el-table-column prop="responsible" label="负责人" width="100" />
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag :type="row.status === '有效' ? 'success' : 'warning'" size="small">{{ row.status }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="130">
            <template #default>
              <el-button link type="primary" size="small">查看</el-button>
              <el-button link type="warning" size="small">修订</el-button>
              <el-button link type="success" size="small">演练</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<style scoped>
.page { padding: 2px; display: flex; flex-direction: column; gap: 14px; }
.kpi-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; }
.kpi-card { background: #fff; border-radius: 8px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.kpi-val { font-size: 22px; font-weight: 700; }
.kpi-unit { font-size: 12px; font-weight: 400; margin-left: 2px; opacity: 0.7; }
.kpi-lbl { font-size: 12px; color: #909399; margin-top: 4px; }

.tabs-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.section-title { font-size: 14px; font-weight: 600; color: #303133; margin-bottom: 10px; }

.dash-layout { display: grid; grid-template-columns: 280px 1fr 280px; gap: 16px; }
.dash-left, .dash-mid, .dash-right { }

.hazard-list { display: flex; flex-direction: column; gap: 8px; }
.hazard-item { border-radius: 8px; padding: 10px; border: 1.5px solid #ebeef5; }
.hazard-item.overdue { border-color: #fca5a5; background: #fff1f1; }
.hazard-item.fixing { border-color: #93c5fd; background: #eff6ff; }
.hazard-item.fixed { border-color: #86efac; background: #f0fdf4; }
.hazard-item.pending { border-color: #fcd34d; background: #fffbeb; }
.hi-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.hi-status { font-size: 12px; font-weight: 600; }
.hi-desc { font-size: 13px; color: #303133; margin-bottom: 4px; font-weight: 500; }
.hi-meta { font-size: 11px; color: #909399; margin-bottom: 2px; }
.hi-deadline { font-size: 11px; }

.risk-legend { font-size: 12px; color: #606266; margin-top: 6px; text-align: center; }

.permit-mini-list { display: flex; flex-direction: column; gap: 8px; }
.permit-mini { border-radius: 8px; padding: 10px; border: 1.5px solid #ebeef5; }
.permit-mini.high { border-color: #fca5a5; background: #fff1f1; }
.permit-mini.mid { border-color: #fcd34d; background: #fffbeb; }
.permit-mini.low { border-color: #86efac; background: #f0fdf4; }
.pm-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.pm-type { font-size: 13px; font-weight: 700; color: #303133; }
.pm-loc { font-size: 12px; color: #606266; margin-bottom: 2px; }
.pm-time { font-size: 12px; color: #0ea5e9; font-weight: 500; margin-bottom: 2px; }
.pm-sup { font-size: 11px; color: #909399; }

.ep-list { display: flex; flex-direction: column; gap: 6px; }
.ep-item { display: flex; justify-content: space-between; align-items: center; padding: 6px 8px; background: #f8fafc; border-radius: 6px; }
.ep-name { font-size: 12px; color: #303133; }
</style>

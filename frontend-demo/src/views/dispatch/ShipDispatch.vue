<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ensureWorkOrderForShip, workOrderPath } from '@/demo/store'
import { getDispatchPlanByShip, startDispatchPlan, dispatchMatchPath, dispatchPlanPath } from '@/demo/dispatchStore'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()

const berths = ref([
  { id: 'B1', name: '1号泊位', maxDwt: 50000, status: 'working',     ship: '港运1001', shipType: '散货船',   cargo: '煤炭',   progress: 68, berthAt: '05-24 06:00', estDep: '05-25 18:00' },
  { id: 'B2', name: '2号泊位', maxDwt: 80000, status: 'working',     ship: '海龙2003', shipType: '矿砂船',   cargo: '铁矿石', progress: 42, berthAt: '05-25 02:00', estDep: '05-26 14:00' },
  { id: 'B3', name: '3号泊位', maxDwt: 50000, status: 'idle',        ship: '',         shipType: '',         cargo: '',       progress: 0,  berthAt: '',            estDep: '' },
  { id: 'B4', name: '4号泊位', maxDwt: 30000, status: 'berthing',    ship: '天洋0088', shipType: '粮食船',   cargo: '大豆',   progress: 15, berthAt: '05-25 09:30', estDep: '05-26 08:00' },
  { id: 'B5', name: '5号泊位', maxDwt: 50000, status: 'maintenance', ship: '',         shipType: '',         cargo: '',       progress: 0,  berthAt: '',            estDep: '' },
  { id: 'B6', name: '6号泊位', maxDwt: 100000, status: 'working',   ship: '振远3301', shipType: '集装箱船', cargo: '集装箱', progress: 85, berthAt: '05-24 18:00', estDep: '05-25 22:00' },
])

const arrivals = ref([
  { arrivalNo: 'SA2026052501', shipName: '港运1001', mmsi: '413001001', cargoType: '煤炭',   expectedTon: 28000, estArrival: '05-24 04:00', actualArrival: '05-24 05:50', status: 'WORKING', ais: true },
  { arrivalNo: 'SA2026052502', shipName: '海龙2003', mmsi: '413002003', cargoType: '铁矿石', expectedTon: 52000, estArrival: '05-25 01:00', actualArrival: '05-25 01:55', status: 'WORKING', ais: true },
  { arrivalNo: 'SA2026052503', shipName: '天洋0088', mmsi: '413000088', cargoType: '大豆',   expectedTon: 18000, estArrival: '05-25 09:00', actualArrival: '05-25 09:28', status: 'BERTHING', ais: true },
  { arrivalNo: 'SA2026052504', shipName: '振远3301', mmsi: '413003301', cargoType: '集装箱', expectedTon: 62000, estArrival: '05-24 17:00', actualArrival: '05-24 17:42', status: 'WORKING', ais: true },
  { arrivalNo: 'SA2026052505', shipName: '兴港8801', mmsi: '413008801', cargoType: '煤炭',   expectedTon: 35000, estArrival: '05-25 16:00', actualArrival: '',            status: 'EN_ROUTE', ais: true },
  { arrivalNo: 'SA2026052506', shipName: '明州2201', mmsi: '413002201', cargoType: '矿石',   expectedTon: 45000, estArrival: '05-26 08:00', actualArrival: '',            status: 'PLANNED', ais: false },
])

const statusMap: Record<string, { label: string; type: 'success' | 'warning' | 'info' | 'danger' | 'primary' }> = {
  PLANNED:   { label: '已计划', type: 'info' },
  EN_ROUTE:  { label: '航行中', type: 'primary' },
  ARRIVAL:   { label: '已到港', type: 'warning' },
  BERTHING:  { label: '靠泊中', type: 'warning' },
  BERTHED:   { label: '已靠泊', type: 'success' },
  WORKING:   { label: '作业中', type: 'primary' },
  DEPARTING: { label: '离港中', type: 'warning' },
  DEPARTED:  { label: '已离港', type: 'info' },
}

// 新建预报对话框
const showPreannounce = ref(false)
const preannounceForm = reactive({
  shipName: '',
  mmsi: '',
  cargoType: '煤炭',
  expectedTon: 30000,
  estArrival: '',
  owner: '',
  berth: '',
  remark: '',
})
const cargoOptions = ['煤炭', '铁矿石', '大豆', '集装箱', '化肥', '矿石', '粮食', '化工品', '钢材', '木材']

function handleSubmitPreannounce() {
  if (!preannounceForm.shipName || !preannounceForm.estArrival) {
    ElMessage.warning('船名和计划到港时间为必填项')
    return
  }
  const idx = arrivals.value.length + 1
  arrivals.value.push({
    arrivalNo: `SA2026052${(500 + idx).toString().slice(-3)}`,
    shipName: preannounceForm.shipName,
    mmsi: preannounceForm.mmsi || '---',
    cargoType: preannounceForm.cargoType,
    expectedTon: preannounceForm.expectedTon,
    estArrival: preannounceForm.estArrival,
    actualArrival: '',
    status: 'PLANNED',
    ais: !!preannounceForm.mmsi,
  })
  ElMessage.success(`船舶预报【${preannounceForm.shipName}】已创建，编号 SA2026052${(500 + idx).toString().slice(-3)}`)
  showPreannounce.value = false
  Object.assign(preannounceForm, { shipName: '', mmsi: '', expectedTon: 30000, estArrival: '', owner: '', berth: '', remark: '' })
}

// 联动：确认靠泊后弹窗询问是否自动生成作业工单
const lastBerthedShip = ref('')
const showWorkOrderHint = ref(false)

function handleConfirmBerth(row: typeof arrivals.value[0]) {
  row.status = 'WORKING'
  row.actualArrival = new Date().toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(/\//g, '-')
  lastBerthedShip.value = row.shipName
  ElMessage.success(`已确认靠泊：${row.shipName}`)
  // 提示是否自动生成作业工单
  ElMessageBox.confirm(
    `船舶【${row.shipName}】已确认靠泊，是否立即为本次作业自动生成工单？`,
    '自动生成作业工单',
    {
      confirmButtonText: '立即生成',
      cancelButtonText: '稍后再说',
      type: 'success',
    }
  ).then(() => {
    const berthName = berths.value.find(b => b.ship === row.shipName)?.name ?? '1号泊位'
    const wo = ensureWorkOrderForShip(row.shipName, berthName)
    const plan = getDispatchPlanByShip(row.shipName)
    if (plan && (plan.status === 'APPROVED' || plan.status === 'DRAFT')) {
      if (plan.status === 'DRAFT') plan.status = 'APPROVED'
      startDispatchPlan(plan)
      ElMessage.info(`调度计划 ${plan.id} 已进入执行，请完成车船匹配`)
    }
    showWorkOrderHint.value = true
    ElMessage.success(`作业工单 ${wo.no} 已为【${row.shipName}】创建`)
  }).catch(() => {
    showWorkOrderHint.value = true  // 即使取消也显示提示
  })
}

function goToWorkOrder(shipName: string) {
  router.push(workOrderPath(undefined, shipName))
}

function goToShipTrack(shipName: string) {
  router.push(`/dispatch/ship-track?ship=${encodeURIComponent(shipName)}`)
}

function goToDispatchMatch(shipName: string) {
  const plan = getDispatchPlanByShip(shipName)
  router.push(dispatchMatchPath(plan?.id, shipName))
}

function goToDispatchPlan(shipName: string) {
  const plan = getDispatchPlanByShip(shipName)
  router.push(dispatchPlanPath(plan?.id, 'overview'))
}

function berthStatusColor(status: string) {
  const m: Record<string, string> = { working: '#10b981', idle: '#e2e8f0', berthing: '#f59e0b', maintenance: '#fca5a5' }
  return m[status] || '#e2e8f0'
}
function berthTextColor(status: string) {
  const m: Record<string, string> = { working: '#fff', idle: '#94a3b8', berthing: '#fff', maintenance: '#ef4444' }
  return m[status] || '#94a3b8'
}
</script>

<template>
  <div class="page">
    <!-- 靠泊→工单联动提示横幅 -->
    <el-alert
      v-if="showWorkOrderHint"
      type="success"
      :closable="true"
      show-icon
      style="margin-bottom:12px"
      @close="showWorkOrderHint = false"
    >
      <template #title>
        已为【{{ lastBerthedShip }}】自动生成作业工单
      </template>
      <template #default>
        工单已创建并分配班组，可前往作业管理查看进度或去计量模块录入数据。
        <el-button type="success" size="small" link @click="goToWorkOrder(lastBerthedShip)">查看工单 →</el-button>
        <el-button type="primary" size="small" link @click="goToDispatchPlan(lastBerthedShip)">调度计划 →</el-button>
        <el-button type="warning" size="small" link @click="goToDispatchMatch(lastBerthedShip)">车船匹配 →</el-button>
        <el-button type="primary" size="small" link style="margin-left:8px" @click="router.push('/cockpit/kanban')">业务看板 →</el-button>
      </template>
    </el-alert>

    <!-- 泊位态势 -->
    <div class="section-card">
      <div class="section-title">泊位实时状态</div>
      <div class="berth-visual">
        <div class="dock-line" />
        <div class="berth-slots">
          <div
            v-for="b in berths"
            :key="b.id"
            class="berth-slot"
            :style="{ background: berthStatusColor(b.status), color: berthTextColor(b.status) }"
            @click="b.ship && goToWorkOrder(b.ship)"
          >
            <div class="bs-name">{{ b.name }}</div>
            <div v-if="b.ship" class="bs-ship">{{ b.ship }}</div>
            <div v-else class="bs-empty">{{ b.status === 'maintenance' ? '维护中' : '空闲' }}</div>
            <div v-if="b.cargo" class="bs-cargo">{{ b.cargo }}</div>
            <div v-if="b.progress > 0" class="bs-prog-wrap">
              <div class="bs-prog-bar" :style="{ width: b.progress + '%' }" />
              <span>{{ b.progress }}%</span>
            </div>
            <div v-if="b.maxDwt" class="bs-dwt">{{ (b.maxDwt / 1000).toFixed(0) }}万吨</div>
            <div v-if="b.ship && b.status === 'working'" class="bs-link">点击查看工单 →</div>
          </div>
        </div>
        <div class="sea-label">海 侧</div>
      </div>
    </div>

    <!-- 船舶到港计划 -->
    <div class="section-card" style="margin-top: 14px">
      <div class="section-header">
        <span class="section-title">船舶到港计划</span>
        <div style="display:flex;gap:8px">
          <el-button size="small" plain @click="router.push('/dispatch/ship-track')">
            <el-icon><Compass /></el-icon>
            追踪地图
          </el-button>
          <el-button type="primary" size="small" @click="showPreannounce = true">
            <el-icon><Plus /></el-icon>
            新建预报
          </el-button>
        </div>
      </div>
      <el-table :data="arrivals" stripe size="small">
        <el-table-column prop="arrivalNo" label="到港编号" width="140" />
        <el-table-column prop="shipName" label="船名" width="100" />
        <el-table-column label="MMSI" width="110">
          <template #default="{ row }">
            <span>{{ row.mmsi }}</span>
            <el-tag v-if="row.ais" type="success" size="small" style="margin-left:4px">AIS</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="cargoType" label="货种" width="80" />
        <el-table-column label="预计吨位" width="100">
          <template #default="{ row }">{{ (row.expectedTon / 10000).toFixed(1) }}万吨</template>
        </el-table-column>
        <el-table-column prop="estArrival" label="计划到港" width="130" />
        <el-table-column label="实际到港" width="130">
          <template #default="{ row }">{{ row.actualArrival || '---' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type" size="small">{{ statusMap[row.status]?.label }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <el-button
              v-if="row.status === 'BERTHING'"
              type="success" size="small"
              @click="handleConfirmBerth(row)"
            >确认靠泊</el-button>
            <el-button
              v-if="row.status === 'EN_ROUTE' || row.status === 'PLANNED'"
              type="primary" size="small" plain
              @click="goToShipTrack(row.shipName)"
            >查看位置</el-button>
            <el-button
              v-if="row.status === 'WORKING'"
              type="primary" size="small" plain
              @click="goToWorkOrder(row.shipName)"
            >查看工单 →</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 新建预报对话框 -->
    <el-dialog v-model="showPreannounce" title="新建船舶预报" width="480px" draggable>
      <el-form :model="preannounceForm" label-width="100px" size="default">
        <el-form-item label="船名" required>
          <el-input v-model="preannounceForm.shipName" placeholder="请输入船舶名称" />
        </el-form-item>
        <el-form-item label="MMSI">
          <el-input v-model="preannounceForm.mmsi" placeholder="9位MMSI编号（选填）" />
        </el-form-item>
        <el-form-item label="货种" required>
          <el-select v-model="preannounceForm.cargoType" style="width:100%">
            <el-option v-for="c in cargoOptions" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item label="预计吨位(t)" required>
          <el-input-number
            v-model="preannounceForm.expectedTon"
            :min="1000" :max="200000" :step="1000"
            style="width:100%"
          />
        </el-form-item>
        <el-form-item label="计划到港" required>
          <el-input v-model="preannounceForm.estArrival" placeholder="如 05-28 14:00" />
        </el-form-item>
        <el-form-item label="船东/代理">
          <el-input v-model="preannounceForm.owner" placeholder="选填" />
        </el-form-item>
        <el-form-item label="申请泊位">
          <el-select v-model="preannounceForm.berth" placeholder="系统自动分配（选填）" style="width:100%">
            <el-option v-for="b in berths" :key="b.id" :label="b.name" :value="b.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="preannounceForm.remark" type="textarea" :rows="2" placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showPreannounce = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitPreannounce">提交预报</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.section-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.section-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.section-title { font-size: 15px; font-weight: 600; color: #303133; margin-bottom: 14px; display: block; }

.berth-visual { position: relative; padding: 16px 0 32px; }
.dock-line { height: 8px; background: linear-gradient(90deg, #334155, #475569, #334155); border-radius: 4px; }
.berth-slots { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin-top: -1px; border-left: 3px solid #475569; border-right: 3px solid #475569; }
.berth-slot { border-radius: 0 0 8px 8px; padding: 12px 10px 10px; min-height: 120px; border: 1px solid rgba(0,0,0,0.08); border-top: none; transition: transform 0.2s; cursor: pointer; }
.berth-slot:hover { transform: translateY(3px); }
.bs-name { font-size: 12px; font-weight: 700; opacity: 0.8; margin-bottom: 6px; }
.bs-ship { font-size: 13px; font-weight: 700; margin-bottom: 2px; }
.bs-empty { font-size: 13px; opacity: 0.6; margin-bottom: 2px; }
.bs-cargo { font-size: 11px; opacity: 0.75; background: rgba(0,0,0,0.08); border-radius: 10px; padding: 1px 6px; display: inline-block; margin-bottom: 4px; }
.bs-prog-wrap { display: flex; align-items: center; gap: 4px; margin-top: 6px; }
.bs-prog-bar { flex: 1; height: 4px; background: rgba(255,255,255,0.6); border-radius: 2px; transition: width 0.5s; }
.bs-prog-wrap span { font-size: 10px; opacity: 0.8; }
.bs-dwt { font-size: 10px; opacity: 0.55; margin-top: 4px; }
.bs-link { font-size: 10px; opacity: 0.7; margin-top: 6px; text-decoration: underline; }
.sea-label { text-align: center; margin-top: 8px; font-size: 12px; color: #94a3b8; letter-spacing: 4px; }
</style>

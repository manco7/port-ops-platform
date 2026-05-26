<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessageBox } from 'element-plus'

const router = useRouter()
const route = useRoute()
const isCollapsed = ref(false)
const username = sessionStorage.getItem('user') || 'admin'

const menuItems = [
  {
    index: 'cockpit',
    icon: 'Monitor',
    title: '运营驾驶舱',
    children: [
      { index: '/cockpit/gm', title: '总经理驾驶舱', icon: 'Trophy' },
      { index: '/cockpit/dispatch', title: '调度中心驾驶舱', icon: 'DataBoard' },
      { index: '/cockpit/ioc', title: 'IOC综合态势', icon: 'View' },
      { index: '/cockpit/kanban', title: '业务全景看板', icon: 'Tickets' },
    ],
  },
  {
    index: 'base',
    icon: 'Grid',
    title: '港区基础平台',
    children: [
      { index: '/base/integration', title: '系统接入管理', icon: 'Share' },
    ],
  },
  {
    index: 'dispatch',
    icon: 'Location',
    title: '运营调度中心',
    children: [
      { index: '/dispatch/plan', title: '调度计划管理', icon: 'Calendar' },
      { index: '/dispatch/vehicle', title: '车辆调度', icon: 'Van' },
      { index: '/dispatch/ship', title: '船舶协同', icon: 'Ship' },
      { index: '/dispatch/vehicle-ship-match', title: '车船匹配', icon: 'Sort' },
      { index: '/dispatch/traffic-efficiency', title: '港区交通效率', icon: 'Guide' },
      { index: '/dispatch/ship-track', title: '船舶追踪地图', icon: 'Compass' },
      { index: '/dispatch/vehicle-map', title: '车辆实况地图', icon: 'Position' },
    ],
  },
  {
    index: 'cargo',
    icon: 'Box',
    title: '货种业务中心',
    children: [
      { index: '/cargo/container', title: '集装箱业务', icon: 'Goods' },
      { index: '/cargo/yard-map', title: '堆场地图', icon: 'MapLocation' },
      { index: '/cargo/bulk-cargo', title: '散杂货业务', icon: 'Grid' },
      { index: '/cargo/silo-storage', title: '筒仓存储', icon: 'DataLine' },
      { index: '/cargo/transit-warehouse', title: '中转库管理', icon: 'OfficeBuilding' },
      { index: '/cargo/site-rental', title: '场地租赁', icon: 'MapLocation' },
      { index: '/cargo/waste-soil', title: '废弃土外运', icon: 'Truck' },
    ],
  },
  {
    index: 'operation',
    icon: 'SetUp',
    title: '作业管理中心',
    children: [
      { index: '/operation/plan', title: '作业工单', icon: 'List' },
      { index: '/operation/loading', title: '装船管理', icon: 'Upload' },
      { index: '/operation/yard', title: '堆场作业', icon: 'OfficeBuilding' },
      { index: '/operation/measurement', title: '作业计量', icon: 'ScaleToOriginal' },
    ],
  },
  {
    index: 'analytics',
    icon: 'DataAnalysis',
    title: '作业分析中心',
    children: [
      { index: '/analytics/efficiency', title: '作业效率分析', icon: 'TrendCharts' },
      { index: '/analytics/forecast', title: '运力测算', icon: 'Odometer' },
    ],
  },
  {
    index: 'safety',
    icon: 'Warning',
    title: '安全作业中心',
    children: [
      { index: '/safety/center', title: '安全管理中心', icon: 'Shield' },
    ],
  },
  {
    index: 'iot',
    icon: 'Connection',
    title: 'IoT与视频中心',
    children: [
      { index: '/iot/devices', title: '设备监控', icon: 'Cpu' },
      { index: '/video/alarms', title: 'AI视频告警', icon: 'VideoCamera' },
    ],
  },
  {
    index: 'sales',
    icon: 'ShoppingBag',
    title: '销售经营中心',
    children: [
      { index: '/sales/targets', title: '销售目标管理', icon: 'Aim' },
      { index: '/sales/customers', title: '客户管理', icon: 'UserFilled' },
      { index: '/sales/contracts', title: '合同管理', icon: 'Stamp' },
      { index: '/sales/freight-rates', title: '运价管理', icon: 'PriceTag' },
      { index: '/sales/business-analysis', title: '经营分析', icon: 'PieChart' },
    ],
  },
  {
    index: 'cost',
    icon: 'Coin',
    title: '成本管理中心',
    children: [
      { index: '/cost/analysis', title: '成本分析', icon: 'Management' },
      { index: '/cost/items', title: '成本科目', icon: 'List' },
    ],
  },
  {
    index: 'billing',
    icon: 'Wallet',
    title: '财务结算中心',
    children: [
      { index: '/billing/auto-charge', title: '自动计费', icon: 'Calculator' },
      { index: '/billing/settlement', title: '结算管理', icon: 'Document' },
      { index: '/billing/e-bill', title: '电子账单', icon: 'Tickets' },
      { index: '/billing/finance-sync', title: '财务对接', icon: 'Connection' },
    ],
  },
]

const currentTitle = computed(() => route.meta.title as string || '港区运营平台')

function toggleCollapse() {
  isCollapsed.value = !isCollapsed.value
}

async function handleLogout() {
  await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
  sessionStorage.removeItem('token')
  router.push('/login')
}
</script>

<template>
  <div class="main-layout">
    <!-- 侧边栏 -->
    <aside class="sidebar" :class="{ collapsed: isCollapsed }">
      <div class="sidebar-logo">
        <span class="logo-icon">⚓</span>
        <span v-if="!isCollapsed" class="logo-text">港区运营平台</span>
      </div>

      <el-menu
        :default-active="route.path"
        :collapse="isCollapsed"
        :collapse-transition="false"
        router
        background-color="#0c4a6e"
        text-color="#bae6fd"
        active-text-color="#38bdf8"
        class="sidebar-menu"
      >
        <template v-for="item in menuItems" :key="item.index">
          <el-menu-item v-if="!item.children" :index="item.index">
            <el-icon><component :is="item.icon" /></el-icon>
            <template #title>{{ item.title }}</template>
          </el-menu-item>
          <el-sub-menu v-else :index="item.index">
            <template #title>
              <el-icon><component :is="item.icon" /></el-icon>
              <span>{{ item.title }}</span>
            </template>
            <el-menu-item
              v-for="child in item.children"
              :key="child.index"
              :index="child.index"
            >
              <el-icon><component :is="child.icon" /></el-icon>
              <template #title>{{ child.title }}</template>
            </el-menu-item>
          </el-sub-menu>
        </template>
      </el-menu>

      <div class="sidebar-collapse-btn" @click="toggleCollapse">
        <el-icon>
          <component :is="isCollapsed ? 'ArrowRightBold' : 'ArrowLeftBold'" />
        </el-icon>
      </div>
    </aside>

    <!-- 主体 -->
    <div class="main-body">
      <!-- 顶栏 -->
      <header class="top-header">
        <div class="header-left">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item>{{ currentTitle }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <el-tag type="success" size="small" style="margin-right: 12px">
            系统运行正常
          </el-tag>
          <el-dropdown @command="handleLogout">
            <span class="user-info">
              <el-avatar size="small" style="background: #0ea5e9; margin-right: 8px">
                {{ username.charAt(0).toUpperCase() }}
              </el-avatar>
              {{ username }}
              <el-icon style="margin-left: 4px"><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <!-- 内容区 -->
      <main class="content-area">
        <router-view />
      </main>
    </div>
  </div>
</template>

<style scoped>
.main-layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

.sidebar {
  width: 220px;
  background: linear-gradient(180deg, #0c4a6e 0%, #0a3d5c 100%);
  display: flex;
  flex-direction: column;
  transition: width 0.25s ease;
  flex-shrink: 0;
  position: relative;
}

.sidebar.collapsed {
  width: 64px;
}

.sidebar-logo {
  height: 56px;
  display: flex;
  align-items: center;
  padding: 0 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  gap: 10px;
  overflow: hidden;
  white-space: nowrap;
}

.logo-icon {
  font-size: 22px;
  flex-shrink: 0;
}

.logo-text {
  font-size: 15px;
  font-weight: 700;
  color: #e0f2fe;
  letter-spacing: 1px;
}

.sidebar-menu {
  flex: 1;
  border-right: none;
  overflow-y: auto;
  overflow-x: hidden;
}

.sidebar-menu :deep(.el-menu-item.is-active) {
  background: rgba(56, 189, 248, 0.18) !important;
  border-right: 2px solid #38bdf8;
}

.sidebar-menu :deep(.el-menu-item:hover),
.sidebar-menu :deep(.el-sub-menu__title:hover) {
  background: rgba(255, 255, 255, 0.05) !important;
}

.sidebar-collapse-btn {
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #94b8d8;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  transition: background 0.2s;
}

.sidebar-collapse-btn:hover {
  background: rgba(255, 255, 255, 0.05);
}

.main-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.top-header {
  height: 56px;
  background: #fff;
  border-bottom: 1px solid #bae6fd;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  flex-shrink: 0;
  box-shadow: 0 1px 4px rgba(12, 74, 110, 0.08);
}

.header-right {
  display: flex;
  align-items: center;
}

.user-info {
  display: flex;
  align-items: center;
  cursor: pointer;
  font-size: 14px;
  color: #303133;
}

.content-area {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  background: #f0f9ff;
}
</style>

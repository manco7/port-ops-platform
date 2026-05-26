import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/Login.vue'),
    },
    {
      path: '/',
      component: () => import('@/views/Layout.vue'),
      redirect: '/cockpit/gm',
      children: [
        {
          path: 'cockpit',
          redirect: '/cockpit/gm',
        },
        {
          path: 'cockpit/gm',
          name: 'DashboardGM',
          component: () => import('@/views/cockpit/DashboardGM.vue'),
          meta: { title: '总经理驾驶舱' },
        },
        {
          path: 'cockpit/dispatch',
          name: 'DashboardDispatch',
          component: () => import('@/views/cockpit/DashboardDispatch.vue'),
          meta: { title: '调度中心驾驶舱' },
        },
        {
          path: 'cockpit/ioc',
          name: 'IOC',
          component: () => import('@/views/cockpit/IOC.vue'),
          meta: { title: 'IOC综合态势' },
        },
        {
          path: 'cockpit/kanban',
          name: 'BusinessKanban',
          component: () => import('@/views/cockpit/BusinessKanban.vue'),
          meta: { title: '业务全景看板' },
        },
        {
          path: 'dispatch/vehicle',
          name: 'VehicleDispatch',
          component: () => import('@/views/dispatch/VehicleDispatch.vue'),
          meta: { title: '车辆调度' },
        },
        {
          path: 'dispatch/ship',
          name: 'ShipDispatch',
          component: () => import('@/views/dispatch/ShipDispatch.vue'),
          meta: { title: '船舶协同' },
        },
        {
          path: 'operation/plan',
          name: 'WorkOrder',
          component: () => import('@/views/operation/WorkOrder.vue'),
          meta: { title: '作业管理' },
        },
        {
          path: 'iot/devices',
          name: 'DeviceMonitor',
          component: () => import('@/views/iot/DeviceMonitor.vue'),
          meta: { title: '设备监控' },
        },
        {
          path: 'video/alarms',
          name: 'AlarmCenter',
          component: () => import('@/views/video/AlarmCenter.vue'),
          meta: { title: 'AI视频告警' },
        },
        // 调度计划管理
        {
          path: 'dispatch/plan',
          name: 'PlanManagement',
          component: () => import('@/views/dispatch/PlanManagement.vue'),
          meta: { title: '调度计划管理' },
        },
        // 调度深化
        {
          path: 'dispatch/vehicle-ship-match',
          name: 'VehicleShipMatch',
          component: () => import('@/views/dispatch/VehicleShipMatch.vue'),
          meta: { title: '车船匹配' },
        },
        {
          path: 'dispatch/traffic-efficiency',
          name: 'TrafficEfficiency',
          component: () => import('@/views/dispatch/TrafficEfficiency.vue'),
          meta: { title: '港区交通效率' },
        },
        // 地图类
        {
          path: 'dispatch/ship-track',
          name: 'ShipTrackMap',
          component: () => import('@/views/dispatch/ShipTrackMap.vue'),
          meta: { title: '船舶追踪地图' },
        },
        {
          path: 'dispatch/vehicle-map',
          name: 'VehicleMap',
          component: () => import('@/views/dispatch/VehicleMap.vue'),
          meta: { title: '车辆实况地图' },
        },
        {
          path: 'cargo/yard-map',
          name: 'YardMap',
          component: () => import('@/views/cargo/YardMap.vue'),
          meta: { title: '集装箱堆场地图' },
        },
        {
          path: 'cargo/silo-storage',
          name: 'SiloStorage',
          component: () => import('@/views/cargo/SiloStorage.vue'),
          meta: { title: '筒仓存储' },
        },
        // 货种业务
        {
          path: 'cargo/container',
          name: 'Container',
          component: () => import('@/views/cargo/Container.vue'),
          meta: { title: '集装箱业务' },
        },
        {
          path: 'cargo/bulk-cargo',
          name: 'BulkCargo',
          component: () => import('@/views/cargo/BulkCargo.vue'),
          meta: { title: '散杂货业务' },
        },
        {
          path: 'cargo/transit-warehouse',
          name: 'TransitWarehouse',
          component: () => import('@/views/cargo/TransitWarehouse.vue'),
          meta: { title: '中转库管理' },
        },
        {
          path: 'cargo/site-rental',
          name: 'SiteRental',
          component: () => import('@/views/cargo/SiteRental.vue'),
          meta: { title: '场地租赁' },
        },
        {
          path: 'cargo/waste-soil',
          name: 'WasteSoil',
          component: () => import('@/views/cargo/WasteSoil.vue'),
          meta: { title: '废弃土外运' },
        },
        // 安全作业
        {
          path: 'safety/center',
          name: 'SafetyCenter',
          component: () => import('@/views/safety/SafetyCenter.vue'),
          meta: { title: '安全管理中心' },
        },
        // 作业管理
        {
          path: 'operation/loading',
          name: 'LoadingManagement',
          component: () => import('@/views/operation/LoadingManagement.vue'),
          meta: { title: '装船管理' },
        },
        {
          path: 'operation/yard',
          name: 'YardOperation',
          component: () => import('@/views/operation/YardOperation.vue'),
          meta: { title: '堆场作业' },
        },
        {
          path: 'operation/measurement',
          name: 'Measurement',
          component: () => import('@/views/operation/Measurement.vue'),
          meta: { title: '作业计量' },
        },
        // 作业分析中心
        {
          path: 'analytics/efficiency',
          name: 'OperationAnalysis',
          component: () => import('@/views/analytics/OperationAnalysis.vue'),
          meta: { title: '作业效率分析' },
        },
        {
          path: 'analytics/forecast',
          name: 'CapacityForecast',
          component: () => import('@/views/analytics/CapacityForecast.vue'),
          meta: { title: '运力测算' },
        },
        // 基础平台
        {
          path: 'base/integration',
          name: 'Integration',
          component: () => import('@/views/base/Integration.vue'),
          meta: { title: '系统接入管理' },
        },
        // 销售经营
        {
          path: 'sales/targets',
          name: 'SalesTargets',
          component: () => import('@/views/sales/SalesTarget.vue'),
          meta: { title: '销售目标管理' },
        },
        {
          path: 'sales/customers',
          name: 'Customers',
          component: () => import('@/views/sales/Customers.vue'),
          meta: { title: '客户管理' },
        },
        {
          path: 'sales/contracts',
          name: 'Contracts',
          component: () => import('@/views/sales/Contracts.vue'),
          meta: { title: '合同管理' },
        },
        {
          path: 'sales/freight-rates',
          name: 'FreightRates',
          component: () => import('@/views/sales/FreightRates.vue'),
          meta: { title: '运价管理' },
        },
        {
          path: 'sales/business-analysis',
          name: 'BusinessAnalysis',
          component: () => import('@/views/sales/BusinessAnalysis.vue'),
          meta: { title: '经营分析' },
        },
        // 成本管理
        {
          path: 'cost/analysis',
          name: 'CostAnalysis',
          component: () => import('@/views/cost/CostAnalysis.vue'),
          meta: { title: '成本分析' },
        },
        {
          path: 'cost/items',
          name: 'CostItems',
          component: () => import('@/views/cost/CostItems.vue'),
          meta: { title: '成本科目' },
        },
        // 财务结算
        {
          path: 'billing/auto-charge',
          name: 'AutoCharge',
          component: () => import('@/views/billing/AutoCharge.vue'),
          meta: { title: '自动计费' },
        },
        {
          path: 'billing/settlement',
          name: 'Settlement',
          component: () => import('@/views/billing/Settlement.vue'),
          meta: { title: '结算管理' },
        },
        {
          path: 'billing/e-bill',
          name: 'EBill',
          component: () => import('@/views/billing/EBill.vue'),
          meta: { title: '电子账单' },
        },
        {
          path: 'billing/finance-sync',
          name: 'FinanceSync',
          component: () => import('@/views/billing/FinanceSync.vue'),
          meta: { title: '财务对接' },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/login',
    },
  ],
})

router.beforeEach((to) => {
  if (to.path !== '/login' && !sessionStorage.getItem('token')) {
    return '/login'
  }
})

export default router

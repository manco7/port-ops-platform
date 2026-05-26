<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import { demoUnhandledAlarmCount } from '@/demo/store'

const throughputRef = ref<HTMLDivElement>()
const vehicleRef = ref<HTMLDivElement>()
let charts: echarts.ECharts[] = []

const now = ref(new Date())
let clockTimer: ReturnType<typeof setInterval>
let dataTimer: ReturnType<typeof setInterval>

// 顶部实时KPI（扁平数值，避免嵌套 ref 导致 TS 报错）
const kpis = ref([
  { label: '今日吞吐量', val: 28640, unit: '吨', color: '#0ea5e9' },
  { label: '在港船舶', val: 4, unit: '艘', color: '#10b981' },
  { label: '港区车辆', val: 86, unit: '辆', color: '#6366f1' },
  { label: '作业工单', val: 12, unit: '单', color: '#f59e0b' },
  { label: '未处理告警', val: demoUnhandledAlarmCount.value, unit: '条', color: '#ef4444' },
  { label: '设备在线率', val: 94, unit: '%', color: '#14b8a6' },
  { label: '门吊在线', val: 11, unit: '/12', color: '#a855f7' },
])

// 港区地图数据
const berths = ref([
  { id: 'B1', x: 70,  status: 'WORKING',  ship: '港运1001', cargo: '煤炭', progress: 68 },
  { id: 'B2', x: 185, status: 'WORKING',  ship: '海龙2003', cargo: '铁矿', progress: 42 },
  { id: 'B3', x: 300, status: 'FREE',     ship: null,       cargo: null,   progress: 0  },
  { id: 'B4', x: 415, status: 'BERTHING', ship: '天洋0088', cargo: '大豆', progress: 12 },
  { id: 'B5', x: 530, status: 'MAINT',    ship: null,       cargo: null,   progress: 0  },
  { id: 'B6', x: 645, status: 'WORKING',  ship: '振远3301', cargo: '箱货', progress: 82 },
])

const vehicles = ref([
  { id: 'V1',  x: 120, y: 195, status: 'MOVING',  dir: 1  },
  { id: 'V2',  x: 260, y: 195, status: 'MOVING',  dir: -1 },
  { id: 'V3',  x: 420, y: 195, status: 'LOADING', dir: 0  },
  { id: 'V4',  x: 560, y: 195, status: 'MOVING',  dir: 1  },
  { id: 'V5',  x: 80,  y: 330, status: 'MOVING',  dir: 1  },
  { id: 'V6',  x: 300, y: 330, status: 'LOADING', dir: 0  },
  { id: 'V7',  x: 500, y: 330, status: 'MOVING',  dir: -1 },
  { id: 'V8',  x: 650, y: 330, status: 'QUEUED',  dir: 0  },
])

const alarms = ref([
  { id: 'A1', x: 96,  y: 155, level: 'HIGH', msg: '人员闯入禁区' },
  { id: 'A2', x: 320, y: 280, level: 'MED',  msg: '设备温度异常' },
  { id: 'A3', x: 550, y: 210, level: 'MED',  msg: 'PM2.5超标' },
])

const alarmList = ref([
  { type: '安全', msg: '1号泊位人员闯入禁区', time: '09:42', level: 'HIGH' },
  { type: 'IoT', msg: '龙门吊温度传感器离线', time: '09:28', level: 'MED' },
  { type: '环保', msg: '散货区PM2.5超标', time: '08:55', level: 'HIGH' },
  { type: '交通', msg: '粤B X1234超速', time: '08:30', level: 'MED' },
])

const shipList = ref([
  { name: '港运1001', berth: '1号', cargo: '煤炭', ton: 12000, eta: '---', progress: 68, status: 'WORKING' },
  { name: '海龙2003', berth: '2号', cargo: '铁矿石', ton: 56000, eta: '---', progress: 42, status: 'WORKING' },
  { name: '天洋0088', berth: '4号', cargo: '大豆', ton: 8500, eta: '---', progress: 12, status: 'BERTHING' },
  { name: '振远3301', berth: '6号', cargo: '集装箱', ton: 9300, eta: '---', progress: 82, status: 'WORKING' },
  { name: '港福601', berth: '---', cargo: '集装箱', ton: 4200, eta: '明日08:00', progress: 0, status: 'INCOMING' },
])

const hours = Array.from({ length: 8 }, (_, i) => `${String(i + 6).padStart(2, '0')}:00`)

function initCharts() {
  if (!throughputRef.value || !vehicleRef.value) return

  const tc = echarts.init(throughputRef.value)
  charts.push(tc)
  tc.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 28, right: 8, top: 8, bottom: 20 },
    xAxis: { type: 'category', data: hours, axisLabel: { fontSize: 10, color: '#64748b' }, axisLine: { lineStyle: { color: '#1e293b' } } },
    yAxis: { type: 'value', axisLabel: { fontSize: 10, color: '#64748b' }, splitLine: { lineStyle: { color: '#1e293b', type: 'dashed' } } },
    series: [{
      type: 'line', smooth: true,
      data: [1200, 2800, 4200, 5600, 6800, 8200, 9600, 11200],
      lineStyle: { color: '#0ea5e9', width: 2 },
      itemStyle: { color: '#0ea5e9' },
      areaStyle: { color: 'rgba(14,165,233,0.15)' },
      symbol: 'none',
    }],
  })

  const vc = echarts.init(vehicleRef.value)
  charts.push(vc)
  vc.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 24, right: 8, top: 8, bottom: 20 },
    xAxis: { type: 'category', data: hours, axisLabel: { fontSize: 10, color: '#64748b' }, axisLine: { lineStyle: { color: '#1e293b' } } },
    yAxis: { type: 'value', axisLabel: { fontSize: 10, color: '#64748b' }, splitLine: { lineStyle: { color: '#1e293b', type: 'dashed' } } },
    series: [
      { type: 'bar', data: [12, 28, 45, 52, 48, 42, 38, 44], barMaxWidth: 14, itemStyle: { color: '#10b981', borderRadius: [3, 3, 0, 0] } },
    ],
  })

  window.addEventListener('resize', () => charts.forEach(c => c.resize()))
}

// 车辆位置动画
function animateVehicles() {
  vehicles.value.forEach(v => {
    if (v.dir !== 0) {
      v.x += v.dir * (2 + Math.random() * 2)
      if (v.x > 750 || v.x < 30) v.dir *= -1
    }
  })
}

const berthStatusColor: Record<string, string> = {
  WORKING: '#0ea5e9',
  FREE: '#10b981',
  BERTHING: '#f59e0b',
  MAINT: '#ef4444',
}
const vehicleStatusColor: Record<string, string> = {
  MOVING: '#0ea5e9',
  LOADING: '#f59e0b',
  QUEUED: '#94a3b8',
}

onMounted(() => {
  initCharts()
  clockTimer = setInterval(() => { now.value = new Date() }, 1000)
  dataTimer = setInterval(() => {
    animateVehicles()
    kpis.value[2].val = 78 + Math.floor(Math.random() * 15)
    kpis.value[0].val += Math.floor(Math.random() * 80)
    kpis.value[4].val = demoUnhandledAlarmCount.value
  }, 800)
})
onUnmounted(() => {
  clearInterval(clockTimer)
  clearInterval(dataTimer)
  charts.forEach(c => c.dispose())
})
</script>

<template>
  <div class="ioc-page">
    <!-- 顶部标题 -->
    <div class="ioc-header">
      <div class="ioc-logo">
        <span class="ioc-badge">IOC</span>
        <span class="ioc-title">港区综合运营管控中心</span>
      </div>
      <div class="ioc-kpis">
        <div v-for="k in kpis" :key="k.label" class="ik-item">
          <span class="ik-val" :style="{ color: k.color }">{{ k.val }}</span>
          <span class="ik-unit">{{ k.unit }}</span>
          <span class="ik-lbl">{{ k.label }}</span>
        </div>
      </div>
      <div class="ioc-clock">
        <div class="ic-time">{{ now.toLocaleTimeString('zh-CN', { hour12: false }) }}</div>
        <div class="ic-date">{{ now.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', weekday: 'short' }) }}</div>
      </div>
    </div>

    <!-- 主体 -->
    <div class="ioc-body">
      <!-- 左侧面板 -->
      <div class="ioc-left">
        <!-- 告警 -->
        <div class="panel">
          <div class="panel-title">
            <span class="pt-dot alarm-dot" />实时告警
            <span class="pt-count">{{ alarmList.filter(a => a.level === 'HIGH').length }} 条高危</span>
          </div>
          <div class="alarm-items">
            <div v-for="a in alarmList" :key="a.msg" class="ai-row" :class="a.level.toLowerCase()">
              <span class="ai-level-dot" />
              <div class="ai-info">
                <div class="ai-msg">{{ a.msg }}</div>
                <div class="ai-meta">{{ a.type }} · {{ a.time }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 船舶列表 -->
        <div class="panel" style="flex: 1">
          <div class="panel-title"><span class="pt-dot ship-dot" />在港/在途船舶</div>
          <div class="ship-items">
            <div v-for="s in shipList" :key="s.name" class="si-row">
              <div class="sir-top">
                <span class="sir-name">{{ s.name }}</span>
                <span class="sir-status" :class="s.status.toLowerCase()">
                  {{ s.status === 'WORKING' ? '作业中' : s.status === 'BERTHING' ? '靠泊中' : '在途' }}
                </span>
              </div>
              <div class="sir-meta">{{ s.berth !== '---' ? s.berth + '号泊位' : '待靠泊' }} · {{ s.cargo }} · {{ (s.ton / 10000).toFixed(1) }}万吨</div>
              <template v-if="s.status !== 'INCOMING'">
                <div class="sir-bar">
                  <div class="sir-fill" :style="{ width: s.progress + '%', background: s.progress > 70 ? '#10b981' : '#0ea5e9' }" />
                </div>
              </template>
              <div v-else class="sir-eta">预计到港：{{ s.eta }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 中间：港区地图 -->
      <div class="ioc-map-wrap">
        <div class="map-title">港区实时态势图</div>
        <svg class="port-map-svg" viewBox="0 0 800 480" preserveAspectRatio="xMidYMid meet">
          <!-- 海域背景 -->
          <defs>
            <linearGradient id="seaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0c3d6b" />
              <stop offset="100%" stop-color="#0d4f8a" />
            </linearGradient>
            <linearGradient id="yardGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#1a2332" />
              <stop offset="100%" stop-color="#162031" />
            </linearGradient>
            <radialGradient id="alarmGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#ef4444" stop-opacity="0.6" />
              <stop offset="100%" stop-color="#ef4444" stop-opacity="0" />
            </radialGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
              <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>

          <!-- 海域 -->
          <rect x="0" y="0" width="800" height="120" fill="url(#seaGrad)" />
          <text x="400" y="30" text-anchor="middle" fill="#1e4976" font-size="18" font-weight="bold" opacity="0.6">南  海</text>

          <!-- 海浪线 -->
          <path d="M0 100 Q100 90 200 100 Q300 110 400 100 Q500 90 600 100 Q700 110 800 100" fill="none" stroke="#1a5f9e" stroke-width="1.5" opacity="0.5" />
          <path d="M0 108 Q100 98 200 108 Q300 118 400 108 Q500 98 600 108 Q700 118 800 108" fill="none" stroke="#1a5f9e" stroke-width="1" opacity="0.3" />

          <!-- 码头壁 -->
          <rect x="0" y="120" width="800" height="12" fill="#2d4a6a" />
          <line x1="0" y1="132" x2="800" y2="132" stroke="#3d6a9e" stroke-width="1" stroke-dasharray="4,2" />

          <!-- 泊位 + 船舶 -->
          <g v-for="b in berths" :key="b.id">
            <!-- 泊位槽 -->
            <rect :x="b.x" y="62" width="95" height="58" rx="3"
              fill="rgba(0,0,0,0.3)" :stroke="berthStatusColor[b.status]" stroke-width="1.5" />

            <!-- 船舶 (如有) -->
            <template v-if="b.ship">
              <rect :x="b.x + 5" y="67" width="85" height="48" rx="4"
                :fill="b.status === 'WORKING' ? 'rgba(14,165,233,0.25)' : 'rgba(245,158,11,0.25)'"
                :stroke="berthStatusColor[b.status]" stroke-width="1" filter="url(#glow)" />
              <!-- 船体形状 -->
              <path :d="`M${b.x + 10} 110 L${b.x + 5} 105 L${b.x + 5} 72 L${b.x + 90} 72 L${b.x + 90} 105 Z`"
                :fill="b.status === 'WORKING' ? 'rgba(14,165,233,0.15)' : 'rgba(245,158,11,0.15)'" stroke="none" />
              <text :x="b.x + 47" y="88" text-anchor="middle" fill="#e2e8f0" font-size="9.5" font-weight="bold">{{ b.ship }}</text>
              <text :x="b.x + 47" y="100" text-anchor="middle" fill="#94a3b8" font-size="8.5">{{ b.cargo }}</text>
              <!-- 进度条 -->
              <rect :x="b.x + 8" y="106" width="79" height="5" rx="2" fill="rgba(255,255,255,0.1)" />
              <rect :x="b.x + 8" y="106" :width="79 * b.progress / 100" height="5" rx="2" :fill="berthStatusColor[b.status]" />
            </template>
            <template v-else>
              <text :x="b.x + 47" y="96" text-anchor="middle" fill="#475569" font-size="10">
                {{ b.status === 'FREE' ? '空泊位' : '维修中' }}
              </text>
            </template>
            <!-- 泊位号 -->
            <text :x="b.x + 47" y="124" text-anchor="middle" fill="#64748b" font-size="9">{{ b.id }}</text>
            <!-- 码头吊机 -->
            <template v-if="b.status === 'WORKING'">
              <line :x1="b.x + 30" y1="132" :x2="b.x + 30" y2="155" stroke="#f59e0b" stroke-width="2" />
              <line :x1="b.x + 20" y1="142" :x2="b.x + 55" y2="142" stroke="#f59e0b" stroke-width="1.5" />
              <line :x1="b.x + 30" y1="142" :x2="b.x + 30" y2="155" stroke="#f59e0b" stroke-width="1" stroke-dasharray="3,2" />
              <line :x1="b.x + 65" y1="132" :x2="b.x + 65" y2="152" stroke="#f59e0b" stroke-width="2" />
              <line :x1="b.x + 55" y1="140" :x2="b.x + 88" y2="140" stroke="#f59e0b" stroke-width="1.5" />
            </template>
          </g>

          <!-- 前方作业道路 -->
          <rect x="0" y="165" width="800" height="28" fill="#1c2a38" />
          <line x1="0" y1="179" x2="800" y2="179" stroke="#334155" stroke-width="1" stroke-dasharray="12,6" />
          <text x="14" y="182" fill="#334155" font-size="9">前沿作业道路</text>

          <!-- 车辆 (动态) -->
          <g v-for="v in vehicles.slice(0, 4)" :key="v.id">
            <rect
              :x="v.x - 10" :y="v.y - 5"
              width="20" height="10" rx="3"
              :fill="vehicleStatusColor[v.status]"
              opacity="0.9"
            />
            <rect
              :x="v.x - 6" :y="v.y - 8"
              width="12" height="4" rx="1"
              :fill="vehicleStatusColor[v.status]"
              opacity="0.6"
            />
          </g>

          <!-- 集装箱堆场 -->
          <rect x="0" y="193" width="380" height="110" fill="url(#yardGrad)" rx="3" />
          <text x="14" y="210" fill="#334155" font-size="9.5" font-weight="600">集装箱堆场</text>
          <!-- 箱格 -->
          <g v-for="row in 4" :key="'cr' + row">
            <g v-for="col in 10" :key="'cc' + col">
              <rect
                :x="12 + (col - 1) * 35" :y="215 + (row - 1) * 22"
                width="32" height="18" rx="1"
                :fill="Math.random() > 0.25 ? 'rgba(14,165,233,0.4)' : 'rgba(255,255,255,0.04)'"
                stroke="rgba(14,165,233,0.2)" stroke-width="0.5"
              />
            </g>
          </g>

          <!-- 散杂货堆场 -->
          <rect x="390" y="193" width="250" height="110" fill="url(#yardGrad)" rx="3" />
          <text x="404" y="210" fill="#334155" font-size="9.5" font-weight="600">散杂货堆场</text>
          <!-- 货堆 圆角 -->
          <ellipse cx="430" cy="250" rx="28" ry="14" fill="rgba(245,158,11,0.3)" stroke="rgba(245,158,11,0.4)" stroke-width="1" />
          <ellipse cx="490" cy="250" rx="24" ry="12" fill="rgba(239,68,68,0.25)" stroke="rgba(239,68,68,0.4)" stroke-width="1" />
          <ellipse cx="550" cy="248" rx="32" ry="16" fill="rgba(245,158,11,0.2)" stroke="rgba(245,158,11,0.3)" stroke-width="1" />
          <ellipse cx="608" cy="252" rx="20" ry="10" fill="rgba(234,179,8,0.3)" stroke="rgba(234,179,8,0.4)" stroke-width="1" />
          <text x="428" y="253" text-anchor="middle" fill="#f59e0b" font-size="8">煤炭</text>
          <text x="488" y="253" text-anchor="middle" fill="#ef4444" font-size="8">铁矿</text>
          <text x="548" y="251" text-anchor="middle" fill="#f59e0b" font-size="8">大豆</text>
          <text x="606" y="255" text-anchor="middle" fill="#eab308" font-size="8">玉米</text>

          <!-- 筒仓区 -->
          <rect x="650" y="193" width="150" height="110" fill="url(#yardGrad)" rx="3" />
          <text x="664" y="210" fill="#334155" font-size="9.5" font-weight="600">筒仓区</text>
          <g v-for="si in 4" :key="'silo' + si">
            <ellipse :cx="670 + (si - 1) * 32" cy="258" rx="12" ry="12" fill="rgba(99,102,241,0.25)" stroke="rgba(99,102,241,0.5)" stroke-width="1.5" />
            <rect :x="658 + (si - 1) * 32" y="246" width="24" height="[30,45,38,22][si-1]" fill="rgba(99,102,241,0.2)" />
            <ellipse :cx="670 + (si - 1) * 32" cy="246" rx="12" ry="4" fill="rgba(99,102,241,0.5)" />
          </g>

          <!-- 主干道 -->
          <rect x="0" y="303" width="800" height="32" fill="#1c2a38" />
          <line x1="0" y1="319" x2="800" y2="319" stroke="#334155" stroke-width="1.5" stroke-dasharray="16,8" />
          <text x="14" y="322" fill="#334155" font-size="9">港区主干道</text>
          <!-- 主干道车辆 -->
          <g v-for="v in vehicles.slice(4)" :key="v.id">
            <rect :x="v.x - 10" :y="v.y - 5" width="20" height="10" rx="3"
              :fill="vehicleStatusColor[v.status]" opacity="0.9" />
            <rect :x="v.x - 6" :y="v.y - 8" width="12" height="4" rx="1"
              :fill="vehicleStatusColor[v.status]" opacity="0.6" />
          </g>

          <!-- 仓库区 -->
          <rect x="0" y="335" width="280" height="80" fill="#182031" rx="3" />
          <text x="14" y="352" fill="#334155" font-size="9.5" font-weight="600">中转仓库区</text>
          <rect x="12" y="358" width="80" height="45" fill="rgba(148,163,184,0.12)" stroke="rgba(148,163,184,0.2)" stroke-width="1" rx="2" />
          <rect x="100" y="358" width="80" height="45" fill="rgba(148,163,184,0.12)" stroke="rgba(148,163,184,0.2)" stroke-width="1" rx="2" />
          <rect x="188" y="358" width="80" height="45" fill="rgba(148,163,184,0.12)" stroke="rgba(148,163,184,0.2)" stroke-width="1" rx="2" />
          <text x="52" y="383" text-anchor="middle" fill="#64748b" font-size="8">A仓</text>
          <text x="140" y="383" text-anchor="middle" fill="#64748b" font-size="8">B仓</text>
          <text x="228" y="383" text-anchor="middle" fill="#64748b" font-size="8">C仓</text>

          <!-- 场地租赁区 -->
          <rect x="290" y="335" width="200" height="80" fill="#182031" rx="3" />
          <text x="304" y="352" fill="#334155" font-size="9.5" font-weight="600">场地租赁区</text>
          <rect x="302" y="358" width="88" height="45" fill="rgba(20,184,166,0.1)" stroke="rgba(20,184,166,0.25)" stroke-width="1" rx="2" />
          <rect x="396" y="358" width="88" height="45" fill="rgba(20,184,166,0.08)" stroke="rgba(20,184,166,0.15)" stroke-width="1" rx="2" />
          <text x="346" y="383" text-anchor="middle" fill="#14b8a6" font-size="8">已租 A区</text>
          <text x="440" y="383" text-anchor="middle" fill="#64748b" font-size="8">空闲 B区</text>

          <!-- 停车等待区 -->
          <rect x="500" y="335" width="300" height="80" fill="#182031" rx="3" />
          <text x="514" y="352" fill="#334155" font-size="9.5" font-weight="600">车辆等待区</text>
          <!-- 排队车辆 -->
          <g v-for="qi in 8" :key="'q' + qi">
            <rect :x="514 + (qi - 1) * 34" y="360" width="28" height="14" rx="3"
              fill="rgba(245,158,11,0.35)" stroke="rgba(245,158,11,0.5)" stroke-width="0.5" />
          </g>
          <text x="650" y="392" text-anchor="middle" fill="#94a3b8" font-size="8">共18辆排队</text>

          <!-- 出入闸口 -->
          <rect x="0" y="415" width="800" height="65" fill="#111827" />
          <line x1="0" y1="415" x2="800" y2="415" stroke="#1e293b" stroke-width="1" />
          <!-- 闸口 -->
          <g v-for="gate in [{ x: 60, label: '入闸1', open: true }, { x: 200, label: '入闸2', open: true }, { x: 340, label: '入闸3', open: false }, { x: 480, label: '出闸1', open: true }, { x: 620, label: '出闸2', open: true }]" :key="gate.label">
            <rect :x="gate.x" y="425" width="80" height="40" rx="4"
              :fill="gate.open ? 'rgba(16,185,129,0.15)' : 'rgba(148,163,184,0.08)'"
              :stroke="gate.open ? '#10b981' : '#334155'" stroke-width="1.5" />
            <rect :x="gate.x + 10" y="432" width="28" height="26" rx="2"
              fill="rgba(255,255,255,0.05)" />
            <rect :x="gate.x + 45" y="432" width="25" height="26" rx="2"
              fill="rgba(255,255,255,0.05)" />
            <text :x="gate.x + 40" y="472" text-anchor="middle" :fill="gate.open ? '#10b981' : '#64748b'" font-size="9">{{ gate.label }}</text>
          </g>
          <text x="400" y="460" text-anchor="middle" fill="#1e293b" font-size="22" font-weight="bold" opacity="0.4">PORT GATE</text>

          <!-- 告警标记 -->
          <g v-for="a in alarms" :key="a.id">
            <circle :cx="a.x" :cy="a.y" r="12" fill="url(#alarmGlow)" opacity="0.6">
              <animate attributeName="r" from="10" to="18" dur="1.5s" repeatCount="indefinite" />
              <animate attributeName="opacity" from="0.8" to="0" dur="1.5s" repeatCount="indefinite" />
            </circle>
            <polygon
              :points="`${a.x},${a.y - 10} ${a.x - 8},${a.y + 5} ${a.x + 8},${a.y + 5}`"
              :fill="a.level === 'HIGH' ? '#ef4444' : '#f59e0b'"
              stroke="rgba(0,0,0,0.5)" stroke-width="0.5"
            />
            <text :x="a.x" :y="a.y + 3" text-anchor="middle" fill="#fff" font-size="7" font-weight="bold">!</text>
          </g>

          <!-- 图例 -->
          <rect x="610" y="193" width="130" height="0" fill="none" />
        </svg>

        <!-- 地图图例 -->
        <div class="map-legend">
          <span v-for="l in [{ color: '#0ea5e9', label: '作业泊位' }, { color: '#10b981', label: '空闲泊位' }, { color: '#f59e0b', label: '靠泊中' }, { color: '#0ea5e9', label: '行进车辆' }, { color: '#f59e0b', label: '装卸中' }, { color: '#ef4444', label: '告警' }]" :key="l.label" class="legend-item">
            <span class="legend-dot" :style="{ background: l.color }" />{{ l.label }}
          </span>
        </div>
      </div>

      <!-- 右侧面板 -->
      <div class="ioc-right">
        <!-- 吞吐量趋势 -->
        <div class="panel">
          <div class="panel-title"><span class="pt-dot" style="background:#0ea5e9" />今日吞吐量趋势 (吨)</div>
          <div ref="throughputRef" style="height: 110px" />
        </div>

        <!-- 车辆流量 -->
        <div class="panel">
          <div class="panel-title"><span class="pt-dot" style="background:#10b981" />进港车辆流量 (辆/时)</div>
          <div ref="vehicleRef" style="height: 100px" />
        </div>

        <!-- 各域在线率 -->
        <div class="panel" style="flex: 1">
          <div class="panel-title"><span class="pt-dot" style="background:#a855f7" />系统状态总览</div>
          <div class="sys-status">
            <div v-for="s in [
              { name: '装卸设备', ok: 11, total: 12 },
              { name: '计量设备', ok: 8, total: 8 },
              { name: 'AI摄像头', ok: 24, total: 26 },
              { name: 'IoT传感器', ok: 38, total: 40 },
              { name: '道闸系统', ok: 5, total: 5 },
            ]" :key="s.name" class="ss-item">
              <span class="ss-name">{{ s.name }}</span>
              <div class="ss-bar-bg">
                <div class="ss-bar-fill" :style="{ width: (s.ok / s.total * 100) + '%', background: s.ok === s.total ? '#10b981' : '#f59e0b' }" />
              </div>
              <span class="ss-rate" :style="{ color: s.ok === s.total ? '#10b981' : '#f59e0b' }">{{ s.ok }}/{{ s.total }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ioc-page { background: #080d14; min-height: 100%; display: flex; flex-direction: column; gap: 8px; padding: 8px; color: #e2e8f0; }

.ioc-header { display: flex; align-items: center; gap: 0; background: rgba(14,165,233,0.06); border-radius: 8px; border: 1px solid rgba(14,165,233,0.15); padding: 8px 14px; }
.ioc-logo { display: flex; align-items: center; gap: 10px; width: 240px; }
.ioc-badge { background: linear-gradient(135deg, #0ea5e9, #6366f1); color: #fff; padding: 3px 10px; border-radius: 4px; font-size: 13px; font-weight: 800; letter-spacing: 0.1em; }
.ioc-title { font-size: 15px; font-weight: 700; color: #e2e8f0; white-space: nowrap; }
.ioc-kpis { display: flex; gap: 0; flex: 1; justify-content: center; }
.ik-item { display: flex; flex-direction: column; align-items: center; padding: 0 18px; border-right: 1px solid rgba(255,255,255,0.06); }
.ik-item:last-child { border-right: none; }
.ik-val { font-size: 20px; font-weight: 700; }
.ik-unit { font-size: 10px; color: #64748b; margin-top: -2px; }
.ik-lbl { font-size: 10px; color: #64748b; }
.ioc-clock { text-align: right; width: 120px; }
.ic-time { font-size: 22px; font-weight: 700; color: #0ea5e9; font-variant-numeric: tabular-nums; }
.ic-date { font-size: 11px; color: #64748b; }

.ioc-body { display: grid; grid-template-columns: 200px 1fr 200px; gap: 8px; flex: 1; }

.panel { background: rgba(255,255,255,0.03); border-radius: 8px; padding: 10px; border: 1px solid rgba(255,255,255,0.06); margin-bottom: 8px; }
.panel:last-child { margin-bottom: 0; }
.panel-title { font-size: 11px; color: #64748b; font-weight: 600; display: flex; align-items: center; gap: 6px; margin-bottom: 8px; }
.pt-dot { width: 6px; height: 6px; border-radius: 50%; }
.alarm-dot { background: #ef4444; box-shadow: 0 0 6px #ef4444; }
.ship-dot { background: #0ea5e9; box-shadow: 0 0 6px #0ea5e9; }
.pt-count { margin-left: auto; color: #ef4444; font-size: 10px; }

.ioc-left, .ioc-right { display: flex; flex-direction: column; }

.alarm-items { display: flex; flex-direction: column; gap: 5px; }
.ai-row { display: flex; align-items: flex-start; gap: 6px; padding: 5px 6px; border-radius: 5px; }
.ai-row.high { background: rgba(239,68,68,0.08); border-left: 2px solid #ef4444; }
.ai-row.med { background: rgba(245,158,11,0.08); border-left: 2px solid #f59e0b; }
.ai-level-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; margin-top: 3px; }
.ai-row.high .ai-level-dot { background: #ef4444; }
.ai-row.med .ai-level-dot { background: #f59e0b; }
.ai-msg { font-size: 11px; color: #e2e8f0; line-height: 1.3; }
.ai-meta { font-size: 10px; color: #64748b; margin-top: 1px; }

.ship-items { display: flex; flex-direction: column; gap: 6px; }
.si-row { padding: 6px 8px; background: rgba(255,255,255,0.02); border-radius: 5px; border: 1px solid rgba(255,255,255,0.04); }
.sir-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px; }
.sir-name { font-size: 12px; font-weight: 600; color: #e2e8f0; }
.sir-status { font-size: 10px; padding: 1px 6px; border-radius: 3px; font-weight: 600; }
.sir-status.working { background: rgba(14,165,233,0.2); color: #0ea5e9; }
.sir-status.berthing { background: rgba(245,158,11,0.2); color: #f59e0b; }
.sir-status.incoming { background: rgba(148,163,184,0.15); color: #94a3b8; }
.sir-meta { font-size: 10px; color: #64748b; margin-bottom: 4px; }
.sir-bar { height: 4px; background: rgba(255,255,255,0.08); border-radius: 2px; overflow: hidden; }
.sir-fill { height: 100%; border-radius: 2px; transition: width 0.5s; }
.sir-eta { font-size: 10px; color: #94a3b8; }

/* 地图 */
.ioc-map-wrap { display: flex; flex-direction: column; }
.map-title { font-size: 12px; color: #64748b; font-weight: 600; margin-bottom: 6px; }
.port-map-svg { width: 100%; border-radius: 10px; border: 1px solid rgba(14,165,233,0.1); background: #0d1829; }
.map-legend { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; padding: 0 4px; }
.legend-item { display: flex; align-items: center; gap: 5px; font-size: 11px; color: #64748b; }
.legend-dot { width: 8px; height: 8px; border-radius: 50%; }

.sys-status { display: flex; flex-direction: column; gap: 7px; }
.ss-item { display: flex; align-items: center; gap: 8px; }
.ss-name { font-size: 11px; color: #94a3b8; width: 68px; flex-shrink: 0; }
.ss-bar-bg { flex: 1; height: 6px; background: rgba(255,255,255,0.06); border-radius: 3px; overflow: hidden; }
.ss-bar-fill { height: 100%; border-radius: 3px; transition: width 0.5s; }
.ss-rate { font-size: 11px; font-weight: 600; width: 32px; text-align: right; }
</style>

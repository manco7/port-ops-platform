<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const activeTab = ref('business')

const businessSystems = ref([
  { code: 'ERP', name: 'ERP系统', vendor: 'SAP ECC 6.0', protocol: 'REST API', syncItems: ['客户档案', '合同', '采购订单', '应收应付'], lastSync: '22:50:00', status: 'ONLINE', frequency: '15分钟' },
  { code: 'TOS', name: 'TOS码头操作系统', vendor: '华海TOS V4', protocol: 'REST API', syncItems: ['船舶计划', '靠泊计划', '装卸指令', '作业数据'], lastSync: '22:55:00', status: 'ONLINE', frequency: '实时' },
  { code: 'WMS', name: 'WMS仓储管理系统', vendor: '海仓WMS V3', protocol: 'REST API + DB视图', syncItems: ['库存余额', '出入库计划', '货位状态'], lastSync: '22:45:00', status: 'ONLINE', frequency: '30分钟' },
  { code: 'WEIGH', name: '地磅管理系统', vendor: '联华地磅 V2', protocol: 'TCP + HTTP', syncItems: ['称重记录', '车辆信息', '皮重档案'], lastSync: '22:55:30', status: 'ONLINE', frequency: '实时' },
])

const iotDevices = ref([
  { code: 'MQTT_GATE', name: 'MQTT道闸接入', protocol: 'MQTT v3.1.1', broker: 'EMQX 5.x', topic: 'port/iot/gate/#', count: 9, online: 7, status: 'ONLINE' },
  { code: 'OPCUA_PLC', name: 'OPC-UA PLC接入', protocol: 'OPC-UA v1.04', endpoint: 'opc.tcp://plc:4840', count: 8, online: 7, status: 'ONLINE' },
  { code: 'MODBUS_BELT', name: 'Modbus输送带', protocol: 'Modbus TCP', host: '192.168.10.20', count: 4, online: 3, status: 'WARN' },
  { code: 'AIS', name: 'AIS接收机', protocol: 'NMEA 0183 / AIS', host: '192.168.10.50', count: 2, online: 2, status: 'ONLINE' },
  { code: 'BEIDOU', name: '北斗GPS终端', protocol: 'HTTP + TCP', count: 34, online: 31, status: 'ONLINE' },
  { code: 'ENV', name: '环保监测设备', protocol: 'HTTP API', count: 6, online: 6, status: 'ONLINE' },
])

const protocolAdapters = [
  { name: 'MQTT适配器', version: '2.1.0', protocol: 'MQTT', status: 'RUNNING', throughput: '1,280条/秒', instances: 2 },
  { name: 'OPC-UA适配器', version: '1.3.2', protocol: 'OPC-UA', status: 'RUNNING', throughput: '320条/秒', instances: 1 },
  { name: 'Modbus适配器', version: '1.1.5', protocol: 'Modbus TCP', status: 'RUNNING', throughput: '85条/秒', instances: 1 },
  { name: 'HTTP-API适配器', version: '3.0.1', protocol: 'HTTP REST', status: 'RUNNING', throughput: '450条/秒', instances: 2 },
  { name: 'NMEA解析器', version: '1.0.8', protocol: 'NMEA/AIS', status: 'RUNNING', throughput: '12条/秒', instances: 1 },
  { name: 'TCP串口适配器', version: '1.4.0', protocol: 'TCP Raw', status: 'RUNNING', throughput: '28条/秒', instances: 1 },
]

function statusColor(s: string) {
  return s === 'ONLINE' || s === 'RUNNING' ? '#10b981' : s === 'WARN' ? '#f59e0b' : '#ef4444'
}

function handleSync(row: typeof businessSystems.value[0]) {
  ElMessage.success(`已触发 ${row.name} 手动同步`)
}
</script>

<template>
  <div class="page">
    <el-tabs v-model="activeTab">
      <!-- 业务系统接入 -->
      <el-tab-pane label="业务系统接入" name="business">
        <div class="sys-cards">
          <div v-for="s in businessSystems" :key="s.code" class="sys-card">
            <div class="sc-top">
              <span class="sc-name">{{ s.name }}</span>
              <div class="sc-dot" :style="{ background: statusColor(s.status) }" />
            </div>
            <div class="sc-vendor">{{ s.vendor }}</div>
            <el-tag type="primary" size="small" style="margin-bottom: 8px">{{ s.protocol }}</el-tag>
            <div class="sc-items">
              <el-tag v-for="item in s.syncItems" :key="item" size="small" style="margin: 2px">{{ item }}</el-tag>
            </div>
            <div class="sc-footer">
              <span class="sc-time">{{ s.lastSync }}</span>
              <span class="sc-freq">{{ s.frequency }}同步</span>
              <el-button size="small" type="primary" plain @click="handleSync(s)">手动同步</el-button>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- IoT设备接入 -->
      <el-tab-pane label="IoT设备接入" name="iot">
        <el-table :data="iotDevices" stripe size="small">
          <el-table-column prop="name" label="接入通道" width="160" />
          <el-table-column prop="protocol" label="协议" width="140" />
          <el-table-column label="连接信息">
            <template #default="{ row }">
              {{ row.broker || row.endpoint || row.host || '---' }}
              {{ row.topic ? `[Topic: ${row.topic}]` : '' }}
            </template>
          </el-table-column>
          <el-table-column label="设备数" width="90">
            <template #default="{ row }">
              <span style="font-weight: 600">{{ row.count }}</span>
            </template>
          </el-table-column>
          <el-table-column label="在线" width="80">
            <template #default="{ row }">
              <span :style="{ color: statusColor(row.status), fontWeight: '600' }">{{ row.online }}</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag :type="row.status === 'ONLINE' ? 'success' : row.status === 'WARN' ? 'warning' : 'danger'" size="small">
                {{ row.status === 'ONLINE' ? '正常' : row.status === 'WARN' ? '警告' : '异常' }}
              </el-tag>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- 协议适配器 -->
      <el-tab-pane label="协议适配器" name="protocol">
        <el-table :data="protocolAdapters" stripe size="small">
          <el-table-column prop="name" label="适配器" width="150" />
          <el-table-column prop="version" label="版本" width="90" />
          <el-table-column prop="protocol" label="协议" width="120" />
          <el-table-column prop="throughput" label="当前吞吐" width="120" />
          <el-table-column label="实例数" prop="instances" width="80" />
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <div style="display: flex; align-items: center; gap: 5px">
                <span class="run-dot" :style="{ background: statusColor(row.status) }" />
                <span :style="{ color: statusColor(row.status) }">{{ row.status === 'RUNNING' ? '运行中' : '停止' }}</span>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<style scoped>
.page { padding: 2px; }
.sys-cards { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
.sys-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); border: 1px solid #ebeef5; }
.sc-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
.sc-name { font-size: 15px; font-weight: 600; color: #303133; }
.sc-dot { width: 10px; height: 10px; border-radius: 50%; }
.sc-vendor { font-size: 12px; color: #909399; margin-bottom: 8px; }
.sc-items { margin-bottom: 10px; min-height: 32px; }
.sc-footer { display: flex; align-items: center; gap: 8px; }
.sc-time { font-size: 11px; color: #c0c4cc; flex: 1; }
.sc-freq { font-size: 11px; color: #909399; }
.run-dot { width: 7px; height: 7px; border-radius: 50%; animation: blink 2s ease infinite; }
@keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
</style>

# 系统与设备集成规范

本文定义港区智能运营协同平台与外部系统、IoT 设备、视频 AI、财务系统的接入规范。目标是通过统一接入模型降低适配成本，并让 AI 可以按适配器模式逐个实现接口。

## 集成总体架构

```mermaid
flowchart TB
  subgraph externalSystems [外部业务系统]
    ERP[ERP]
    TOS[TOS]
    WMS[WMS]
    Finance[用友金蝶浪潮]
    Bank[银行和微信支付]
  end

  subgraph devices [港区设备]
    Weighbridge[地磅]
    Gate[道闸]
    Lpr[车牌识别]
    AIS[AIS]
    Beidou[北斗]
    PLC[PLC]
    Env[环保设备]
    Camera[摄像头]
  end

  subgraph edge [边缘接入]
    EdgeGateway[边缘网关]
    VideoEdge[视频AI边缘节点]
    ProtocolAdapter[协议适配器]
  end

  subgraph platform [平台接入层]
    IntegrationService[integration-service]
    IotAccess[iot-access-service]
    VideoAi[video-ai-service]
    MessageBus[消息总线]
  end

  externalSystems --> IntegrationService
  devices --> EdgeGateway
  Camera --> VideoEdge
  EdgeGateway --> ProtocolAdapter
  ProtocolAdapter --> IotAccess
  VideoEdge --> VideoAi
  IntegrationService --> MessageBus
  IotAccess --> MessageBus
  VideoAi --> MessageBus
```

## 统一接入原则

- 外部系统接入走 `integration-service`，设备接入走 `iot-access-service`，视频算法结果走 `video-ai-service`。
- 所有接入数据先落接入日志，再进入业务服务，避免接口失败无法追溯。
- 第三方系统调用必须具备幂等键，幂等键优先使用外部业务单号。
- 平台对外提供 REST API、消息订阅、文件交换三种方式。
- 设备数据统一转换为标准设备事件，不让业务服务直接处理协议细节。
- 控制类指令必须具备权限校验、业务决策、命令下发、设备回执、审计日志完整链路。
- 关键系统必须支持离线补偿和人工重试。

## 接入通用协议

### REST API

请求头：

```http
X-Tenant-Id: tenant_001
X-Request-Id: req_202605250001
X-Client-Id: erp-client
Authorization: Bearer <token>
Content-Type: application/json
```

响应格式：

```json
{
  "code": "0",
  "message": "success",
  "requestId": "req_202605250001",
  "data": {}
}
```

错误码规范：

- `0`：成功
- `400001`：参数错误
- `401001`：认证失败
- `403001`：无权限
- `409001`：幂等冲突
- `500001`：内部错误
- `600001`：外部系统不可用
- `700001`：设备不可用

### 消息事件

Topic 命名：

- 业务事件：`port.biz.{domain}.{event}`
- 设备事件：`port.iot.{deviceType}.{event}`
- 视频事件：`port.video.{algorithm}.{event}`
- 集成事件：`port.integration.{systemCode}.{event}`

示例：

- `port.iot.weighbridge.weight_captured`
- `port.iot.gate.barrier_opened`
- `port.video.safety.alarm_raised`
- `port.biz.operation.work_order_completed`
- `port.biz.billing.statement_confirmed`

消息要求：

- 生产端至少一次投递。
- 消费端必须幂等。
- 关键事件保存事件日志，便于重放。
- 事件 payload 禁止包含大文件，图片和视频只传对象存储 URL。

### 文件交换

适用场景：

- 历史数据迁移。
- 财务批量凭证。
- 大批量客户、合同、货源和计费记录导入。

规范：

- 文件格式：CSV、XLSX、JSON Lines。
- 字符集：UTF-8。
- 文件命名：`{systemCode}_{bizType}_{yyyyMMddHHmmss}.{ext}`。
- 文件上传至 MinIO 或 SFTP，平台记录校验结果、导入结果和错误明细。

## ERP 接入

接入范围：

- 客户基础资料。
- 合同和订单。
- 采购、销售、库存相关财务基础数据。
- 经营收入和费用归集结果。

推荐方式：

- 优先 REST API。
- 老系统可使用数据库视图或文件交换，但必须通过 `integration-service` 适配。

数据方向：

- ERP -> 平台：客户、供应商、合同、订单、财务科目。
- 平台 -> ERP：作业完成数据、计费结果、结算确认结果、成本归集结果。

关键接口：

```http
POST /api/integration/v1/erp/customers/sync
POST /api/integration/v1/erp/contracts/sync
POST /api/integration/v1/erp/operation-results/push
POST /api/integration/v1/erp/cost-results/push
```

幂等键：

- 客户：`erpCustomerCode`
- 合同：`erpContractNo`
- 结算：`statementNo`

## TOS 接入

接入范围：

- 船舶计划、靠泊计划、装卸任务、集装箱或散杂货作业数据。
- 泊位状态、船舶进出港、作业进度。

数据方向：

- TOS -> 平台：船舶计划、靠泊计划、作业计划、作业指令。
- 平台 -> TOS：车辆调度结果、地磅计量结果、作业完成量、异常告警。

关键接口：

```http
POST /api/integration/v1/tos/ship-plans/sync
POST /api/integration/v1/tos/berth-schedules/sync
POST /api/integration/v1/tos/work-instructions/sync
POST /api/integration/v1/tos/operation-measurements/push
```

字段映射重点：

- TOS 船舶编码 -> `master.ships.external_code_mapping`
- TOS 泊位编码 -> `master.berths.code`
- TOS 作业指令号 -> `operation.work_orders.external_order_no`

## WMS 接入

接入范围：

- 仓库、库区、堆位、库存、入库、出库、转堆。
- 货源、货种、批次、库存锁定和库存调整。

数据方向：

- WMS -> 平台：库存余额、出入库计划、库位状态。
- 平台 -> WMS：车辆入出港、作业计量、转堆结果、装卸完成量。

关键接口：

```http
POST /api/integration/v1/wms/inventory/sync
POST /api/integration/v1/wms/inbound-plans/sync
POST /api/integration/v1/wms/outbound-plans/sync
POST /api/integration/v1/wms/inventory-movements/push
```

一致性策略：

- 作业现场以平台作业数据为准。
- 库存账以 WMS 或平台双方约定的权威系统为准。
- 对账任务每日执行，差异进入 `integration.sync_logs` 和人工处理队列。

## 地磅接入

支持方式：

- 串口转 TCP。
- HTTP API。
- 数据库视图读取。
- MQTT 上报。

标准事件：

```json
{
  "eventType": "WeighbridgeWeightCaptured",
  "deviceCode": "WB-001",
  "plateNo": "粤B12345",
  "grossWeightTon": 49.82,
  "tareWeightTon": 17.36,
  "netWeightTon": 32.46,
  "weighingType": "IN",
  "capturedAt": "2026-05-25T10:20:00+08:00",
  "rawDataId": "raw_001"
}
```

业务联动：

1. 地磅上报重量。
2. `iot-access-service` 标准化事件。
3. `dispatch-service` 匹配车辆预约和进港记录。
4. `operation-service` 生成作业计量。
5. 异常重量进入人工复核。

异常规则：

- 车牌为空。
- 毛重小于皮重。
- 重量超出设备量程。
- 同一车辆短时间重复称重。
- 未匹配有效预约。

## 道闸和车牌识别接入

车牌识别标准事件：

```json
{
  "eventType": "PlateRecognized",
  "deviceCode": "LPR-GATE-01",
  "gateCode": "GATE-IN-01",
  "plateNo": "粤B12345",
  "confidence": 0.9821,
  "snapshotUrl": "minio://video/plate/20260525/001.jpg",
  "recognizedAt": "2026-05-25T10:10:00+08:00"
}
```

道闸命令：

```json
{
  "commandType": "OpenGate",
  "deviceCode": "GATE-IN-01",
  "reason": "VEHICLE_APPOINTMENT_MATCHED",
  "operatorId": "system",
  "businessRefId": "appointment_001"
}
```

控制规则：

- 是否开闸由 `dispatch-service` 决策。
- `iot-access-service` 只负责命令下发和回执。
- 所有人工开闸必须记录原因和操作人。
- 识别置信度低于阈值进入人工确认。

## AIS 和北斗接入

AIS 数据：

- MMSI。
- 船名。
- 经度、纬度。
- 航速、航向。
- 预计到港时间。
- 采集时间。

标准事件：

```json
{
  "eventType": "AisPositionReceived",
  "mmsi": "413000001",
  "shipName": "PORT SHIP 01",
  "longitude": 113.92345678,
  "latitude": 22.54321678,
  "speedKn": 8.2,
  "courseDeg": 135.5,
  "receivedAt": "2026-05-25T10:00:00+08:00"
}
```

北斗数据：

- 车辆或设备终端编号。
- 经度、纬度、速度、方向。
- 定位状态、电量、信号强度。

应用场景：

- 船舶地图跟踪。
- 车辆轨迹。
- 设备移动定位。
- 靠泊 ETA 和拥堵预测。

## PLC、OPC-UA、Modbus 接入

适用设备：

- 吊机。
- 输送带。
- 装船机。
- 卸船机。
- 环保监测设备。
- 泵站和电气设备。

采集策略：

- 低频状态：10 秒到 60 秒。
- 高频运行参数：1 秒到 5 秒。
- 告警点位：实时订阅或变化上报。

点位模型：

```json
{
  "deviceCode": "CRANE-001",
  "metricCode": "motor_current",
  "metricName": "电机电流",
  "dataType": "DOUBLE",
  "unit": "A",
  "protocol": "OPC_UA",
  "address": "ns=2;s=Crane001.Motor.Current",
  "collectIntervalMs": 5000
}
```

数据质量：

- `GOOD`：正常。
- `BAD`：设备异常或读取失败。
- `UNCERTAIN`：网络抖动、时间戳异常或值超限。

## 环保设备接入

监测指标：

- PM2.5、PM10、TSP。
- 噪声。
- 风速、风向、温度、湿度。
- 废水、废气相关指标。

事件用途：

- 实时环保态势。
- 超标告警。
- 作业调度联动，例如大风天气限制部分作业。
- 碳排放和能源成本分析。

## 摄像头和视频 AI 接入

视频流接入：

- RTSP。
- GB28181。
- ONVIF。
- 厂商 SDK。

算法任务配置：

```json
{
  "cameraCode": "CAM-YARD-001",
  "algorithmCode": "helmet_detection",
  "roi": [
    {"x": 0.12, "y": 0.2},
    {"x": 0.88, "y": 0.2},
    {"x": 0.9, "y": 0.85},
    {"x": 0.1, "y": 0.85}
  ],
  "threshold": 0.85,
  "enabled": true
}
```

AI 告警事件：

```json
{
  "eventType": "AiAlarmRaised",
  "cameraCode": "CAM-YARD-001",
  "algorithmCode": "helmet_detection",
  "alarmType": "NO_HELMET",
  "confidence": 0.9312,
  "severity": "HIGH",
  "snapshotUrl": "minio://video/alarm/20260525/001.jpg",
  "alarmTime": "2026-05-25T10:15:00+08:00"
}
```

## 财务系统接入

支持对象：

- 用友。
- 金蝶。
- 浪潮。
- 银行支付。
- 微信支付。

接入范围：

- 客户和供应商档案。
- 应收应付单据。
- 收付款记录。
- 凭证生成。
- 保证金账户。
- 发票和账单状态。

平台到财务：

```http
POST /api/integration/v1/finance/receivables/push
POST /api/integration/v1/finance/payables/push
POST /api/integration/v1/finance/vouchers/push
POST /api/integration/v1/finance/payments/push
```

财务到平台：

```http
POST /api/integration/v1/finance/payment-results/callback
POST /api/integration/v1/finance/invoice-status/callback
POST /api/integration/v1/finance/customer-credit/sync
```

对账策略：

- 结算单确认后才能推送财务。
- 财务系统返回凭证号后回写平台。
- 支付结果必须通过回调和日终对账双通道确认。
- 金额字段统一使用 decimal，禁止浮点类型。

## 集成监控和补偿

每次同步必须记录：

- 外部系统编码。
- 接口名称。
- 请求参数摘要。
- 响应结果。
- 幂等键。
- 重试次数。
- 错误码。
- 错误堆栈或错误消息。
- 业务关联 ID。

补偿机制：

- 自动重试：网络抖动、外部系统 5xx、超时。
- 人工补偿：字段映射错误、主数据缺失、业务校验失败。
- 事件重放：消费失败或下游服务恢复后重放。
- 对账修复：每日生成差异清单并人工确认。

## 安全要求

- 外部系统访问使用专用内网或 VPN。
- API 认证支持 OAuth2 Client Credentials、AK/SK、国密签名。
- 设备网和业务网分区，设备数据经边缘网关进入平台。
- 控制类命令必须记录审计并限制来源。
- 视频和图片访问必须使用临时签名 URL 或内网授权访问。
- 财务接口必须启用双向 TLS 或专线。

# 服务边界设计

本文定义港区智能运营协同平台的微服务拆分、职责范围、数据归属、API 边界和事件边界。服务边界遵循“业务能力内聚、数据自治、通过 API 和事件协作”的原则。

## 服务分层

```mermaid
flowchart TB
  subgraph foundation [基础服务]
    identity[identity-service]
    master[master-data-service]
    workflow[workflow-service]
    file[file-service]
    notification[notification-service]
  end

  subgraph access [接入服务]
    gateway[api-gateway]
    integration[integration-service]
    iot[iot-access-service]
    video[video-ai-service]
  end

  subgraph business [业务服务]
    dispatch[dispatch-service]
    operation[operation-service]
    sales[sales-service]
    cost[cost-service]
    billing[billing-service]
  end

  subgraph intelligence [智能分析服务]
    analytics[analytics-service]
    dashboard[dashboard-service]
  end

  gateway --> identity
  gateway --> master
  gateway --> dispatch
  gateway --> operation
  integration --> master
  iot --> dispatch
  iot --> operation
  video --> operation
  dispatch --> operation
  operation --> billing
  sales --> billing
  cost --> billing
  analytics --> dashboard
```

## 统一服务规范

所有业务服务统一采用以下工程约束：

- REST API 路径使用 `/api/{service}/{version}`，例如 `/api/dispatch/v1/vehicle-appointments`。
- 内部服务调用优先通过 OpenFeign 或 gRPC，跨服务状态变更优先通过事件。
- 每个服务拥有独立 schema，例如 `dispatch.*`、`operation.*`，禁止其他服务直接写入。
- 所有写操作必须记录操作审计，包括操作者、组织、来源 IP、请求 ID、业务对象、前后状态。
- 所有事件必须带 `eventId`、`eventType`、`occurredAt`、`sourceService`、`tenantId`、`traceId`。
- 对外 API 必须生成 OpenAPI 文档，字段使用清晰中文注释。
- 关键状态机必须显式定义状态枚举和合法流转，不允许前端直接传任意状态。

## 服务清单

### api-gateway

职责：

- 统一入口、路由转发、鉴权、限流、接口审计、灰度路由。
- 聚合用户身份、租户、组织、岗位、数据权限上下文。
- 提供 Web、移动端、运营大屏、第三方系统的统一入口。

数据归属：

- 不持久化核心业务数据。
- 可持久化网关路由、限流策略、客户端凭证、API 访问日志。

核心 API：

- `POST /api/auth/v1/login`
- `POST /api/auth/v1/refresh-token`
- `GET /api/gateway/v1/routes`
- `GET /api/gateway/v1/api-audit-logs`

事件：

- 输出：`ApiAccessLogged`、`ApiRateLimitTriggered`、`ApiAuthFailed`

### identity-service

职责：

- 用户、组织、岗位、角色、权限、菜单、数据权限、单点登录。
- 操作审计、安全审计、登录日志、密码策略。
- 支持港区、部门、班组、外协单位、客户账号的组织隔离。

核心实体：

- `User`、`Organization`、`Role`、`Permission`、`Menu`、`DataScope`、`LoginLog`、`AuditLog`

数据库：

- `identity.users`
- `identity.organizations`
- `identity.roles`
- `identity.permissions`
- `identity.user_roles`
- `identity.role_permissions`
- `identity.audit_logs`
- `identity.login_logs`

核心 API：

- `GET /api/identity/v1/users`
- `POST /api/identity/v1/users`
- `PUT /api/identity/v1/users/{id}/status`
- `GET /api/identity/v1/organizations/tree`
- `POST /api/identity/v1/roles/{id}/permissions`
- `GET /api/identity/v1/current-user`

事件：

- 输出：`UserCreated`、`UserDisabled`、`RolePermissionChanged`、`AuditLogCreated`

### master-data-service

职责：

- 统一维护港区资源、客户资源和业务基础字典。
- 管理港区、泊位、堆场、库区、堆位、设备、船舶、车辆、货种、客户、班组。
- 为调度、作业、计费、销售、成本、分析提供标准编码。

核心实体：

- `PortArea`、`Berth`、`Yard`、`Warehouse`、`StackPosition`、`Device`、`Ship`、`Vehicle`、`CargoType`、`Customer`、`Team`

数据库：

- `master.port_areas`
- `master.berths`
- `master.yards`
- `master.warehouses`
- `master.stack_positions`
- `master.devices`
- `master.ships`
- `master.vehicles`
- `master.cargo_types`
- `master.customers`
- `master.teams`
- `master.dict_items`

核心 API：

- `GET /api/master/v1/berths`
- `GET /api/master/v1/yards`
- `GET /api/master/v1/devices`
- `POST /api/master/v1/vehicles`
- `GET /api/master/v1/customers`
- `GET /api/master/v1/cargo-types`

事件：

- 输出：`MasterDataChanged`、`DeviceRegistered`、`BerthStatusChanged`、`VehicleRegistered`
- 输入：`DeviceOnlineStatusChanged`

### integration-service

职责：

- 对接 ERP、TOS、WMS、地磅系统、财务系统、银行支付、第三方物流平台。
- 提供接口编排、字段映射、幂等控制、失败重试、同步日志和人工补偿。
- 维护外部系统编码和平台主数据编码的映射关系。

核心实体：

- `ExternalSystem`、`IntegrationEndpoint`、`FieldMapping`、`SyncTask`、`SyncLog`、`ExternalCodeMapping`

数据库：

- `integration.external_systems`
- `integration.endpoints`
- `integration.field_mappings`
- `integration.sync_tasks`
- `integration.sync_logs`
- `integration.external_code_mappings`

核心 API：

- `POST /api/integration/v1/sync-tasks`
- `GET /api/integration/v1/sync-logs`
- `POST /api/integration/v1/external-systems/{id}/test`
- `POST /api/integration/v1/mappings/import`

事件：

- 输出：`ExternalSyncSucceeded`、`ExternalSyncFailed`、`ExternalCodeMapped`
- 输入：`BillingStatementConfirmed`、`WeighingCompleted`、`OperationCompleted`

### iot-access-service

职责：

- 接入 MQTT、OPC-UA、Modbus、HTTP API、设备 SDK。
- 统一摄像头、AIS、北斗、PLC、道闸、地磅、环保设备的设备事件模型。
- 维护设备在线状态、遥测数据、命令下发、指令回执。

核心实体：

- `DeviceConnection`、`DeviceTelemetry`、`DeviceCommand`、`DeviceEvent`、`ProtocolAdapter`、`TopicRoute`

数据库：

- `iot.device_connections`
- `iot.device_events`
- `iot.device_commands`
- `iot.protocol_adapters`
- `iot.topic_routes`
- 时序数据写入 `ts.device_telemetry`

核心 API：

- `POST /api/iot/v1/device-events`
- `GET /api/iot/v1/devices/{id}/telemetry/latest`
- `POST /api/iot/v1/devices/{id}/commands`
- `GET /api/iot/v1/device-connections`

事件：

- 输出：`DeviceTelemetryReceived`、`DeviceOnlineStatusChanged`、`GateBarrierOpened`、`WeighbridgeWeightCaptured`、`AisPositionReceived`
- 输入：`OpenGateRequested`、`CloseGateRequested`、`CapturePlateRequested`

### video-ai-service

职责：

- 管理摄像头流地址、算法任务、识别结果、AI 告警、截图和录像片段。
- 支撑安全帽识别、越界识别、烟火识别、车辆统计、作业监控、堆场监控。
- 负责算法模型版本管理、算法任务下发、告警置信度和规则配置。

核心实体：

- `CameraStream`、`AiAlgorithm`、`AiTask`、`AiDetectionResult`、`AiAlarm`、`VideoSnapshot`

数据库：

- `video.camera_streams`
- `video.ai_algorithms`
- `video.ai_tasks`
- `video.ai_detection_results`
- `video.ai_alarms`
- `video.video_snapshots`

核心 API：

- `GET /api/video/v1/cameras`
- `POST /api/video/v1/ai-tasks`
- `GET /api/video/v1/alarms`
- `PUT /api/video/v1/alarms/{id}/handle`
- `GET /api/video/v1/statistics/vehicle-count`

事件：

- 输出：`AiAlarmRaised`、`AiAlarmHandled`、`VehicleCountDetected`、`SafetyViolationDetected`
- 输入：`CameraRegistered`、`OperationAreaChanged`

### dispatch-service

职责：

- 车辆预约进港、排队叫号、车牌识别、道闸联动、地磅联动。
- 船舶到港登记、AIS 定位、泊位状态、靠泊计划、船舶地图跟踪。
- 管理调度规则、排队策略、优先级、临时放行和异常处理。

核心实体：

- `VehicleAppointment`、`VehicleQueueTicket`、`GatePassRecord`、`WeighingLinkRecord`、`ShipArrival`、`BerthSchedule`、`ShipTrackPoint`

数据库：

- `dispatch.vehicle_appointments`
- `dispatch.vehicle_queue_tickets`
- `dispatch.gate_pass_records`
- `dispatch.weighing_link_records`
- `dispatch.ship_arrivals`
- `dispatch.berth_schedules`
- `dispatch.ship_track_points`

核心 API：

- `POST /api/dispatch/v1/vehicle-appointments`
- `POST /api/dispatch/v1/vehicle-queue/call-next`
- `POST /api/dispatch/v1/gates/{gateId}/open`
- `POST /api/dispatch/v1/ship-arrivals`
- `POST /api/dispatch/v1/berth-schedules`
- `GET /api/dispatch/v1/ship-map/tracks`

事件：

- 输出：`VehicleAppointmentCreated`、`VehicleCalled`、`VehicleEnteredPort`、`VehicleExitedPort`、`ShipArrived`、`BerthScheduled`
- 输入：`PlateRecognized`、`WeighbridgeWeightCaptured`、`AisPositionReceived`、`BerthStatusChanged`

### operation-service

职责：

- 作业计划、船舶作业计划、装卸计划、班组计划、设备计划、日夜班计划。
- 装船、卸船、堆场、转堆、出入库、车辆作业、现场作业管理。
- 作业计量、吨位统计、作业量统计、结算数据生成。

核心实体：

- `OperationPlan`、`ShipOperationPlan`、`LoadingTask`、`UnloadingTask`、`YardTask`、`InventoryMovement`、`WorkShift`、`WorkOrder`、`OperationMeasurement`

数据库：

- `operation.operation_plans`
- `operation.ship_operation_plans`
- `operation.loading_tasks`
- `operation.unloading_tasks`
- `operation.yard_tasks`
- `operation.inventory_movements`
- `operation.work_shifts`
- `operation.work_orders`
- `operation.operation_measurements`

核心 API：

- `POST /api/operation/v1/operation-plans`
- `POST /api/operation/v1/work-orders`
- `PUT /api/operation/v1/work-orders/{id}/start`
- `PUT /api/operation/v1/work-orders/{id}/complete`
- `POST /api/operation/v1/measurements`
- `GET /api/operation/v1/statistics/throughput`

事件：

- 输出：`OperationPlanApproved`、`WorkOrderStarted`、`WorkOrderCompleted`、`InventoryChanged`、`OperationMeasured`、`SettlementDataGenerated`
- 输入：`ShipArrived`、`VehicleEnteredPort`、`WeighbridgeWeightCaptured`、`AiAlarmRaised`

### sales-service

职责：

- 客户管理、客户画像、信用等级、航运公司、货主、车队。
- 合同管理、装卸合同、仓储合同、包干合同、价格规则、阶梯计费。
- 货源管理、运价管理、经营分析基础数据。

核心实体：

- `CustomerProfile`、`CustomerCredit`、`Contract`、`ContractPriceRule`、`CargoSource`、`FreightRate`、`BusinessOpportunity`

数据库：

- `sales.customer_profiles`
- `sales.customer_credits`
- `sales.contracts`
- `sales.contract_price_rules`
- `sales.cargo_sources`
- `sales.freight_rates`
- `sales.business_opportunities`

核心 API：

- `POST /api/sales/v1/customers/{id}/profile`
- `POST /api/sales/v1/contracts`
- `PUT /api/sales/v1/contracts/{id}/submit`
- `POST /api/sales/v1/freight-rates`
- `GET /api/sales/v1/analysis/customer-contribution`

事件：

- 输出：`ContractApproved`、`PriceRuleChanged`、`CustomerCreditChanged`
- 输入：`OperationCompleted`、`BillingStatementConfirmed`

### cost-service

职责：

- 单船、单吨、单车、单泊位成本核算。
- 设备能耗、维修、停机损失、利用率分析。
- 班组工时、外包成本、电耗、油耗、岸电、碳排放。

核心实体：

- `CostItem`、`OperationCost`、`EquipmentCost`、`LaborCost`、`EnergyCost`、`CarbonEmissionRecord`

数据库：

- `cost.cost_items`
- `cost.operation_costs`
- `cost.equipment_costs`
- `cost.labor_costs`
- `cost.energy_costs`
- `cost.carbon_emission_records`

核心 API：

- `POST /api/cost/v1/cost-items`
- `POST /api/cost/v1/operation-costs/calculate`
- `GET /api/cost/v1/analysis/cost-per-ton`
- `GET /api/cost/v1/analysis/equipment-utilization`
- `GET /api/cost/v1/analysis/carbon-emissions`

事件：

- 输出：`OperationCostCalculated`、`EnergyCostCalculated`
- 输入：`WorkOrderCompleted`、`DeviceTelemetryReceived`、`OperationMeasured`

### billing-service

职责：

- 自动计费、费用项生成、装卸费、仓储费、港杂费、滞港费、过磅费。
- 应收、应付、分账、多客户结算、电子账单、在线确认、在线对账。
- 财务系统对接、电子支付、保证金管理。

核心实体：

- `FeeItem`、`BillingRule`、`ChargeRecord`、`SettlementStatement`、`InvoiceBill`、`Receivable`、`Payable`、`PaymentRecord`、`DepositAccount`

数据库：

- `billing.fee_items`
- `billing.billing_rules`
- `billing.charge_records`
- `billing.settlement_statements`
- `billing.invoice_bills`
- `billing.receivables`
- `billing.payables`
- `billing.payment_records`
- `billing.deposit_accounts`

核心 API：

- `POST /api/billing/v1/charges/generate`
- `GET /api/billing/v1/settlement-statements`
- `PUT /api/billing/v1/settlement-statements/{id}/confirm`
- `POST /api/billing/v1/payments`
- `POST /api/billing/v1/finance-sync`

事件：

- 输出：`ChargeGenerated`、`SettlementStatementCreated`、`BillingStatementConfirmed`、`PaymentReceived`
- 输入：`SettlementDataGenerated`、`ContractApproved`、`PriceRuleChanged`

### analytics-service

职责：

- 作业效率分析、设备效率、堆场效率、车辆效率、装卸效率。
- 作业时长预测、吞吐量预测、拥堵预测、泊位占用预测。
- 管理指标口径、离线任务、实时指标、预测模型结果。

核心实体：

- `MetricDefinition`、`MetricSnapshot`、`PredictionTask`、`PredictionResult`、`AnalysisReport`

数据库：

- `analytics.metric_definitions`
- `analytics.metric_snapshots`
- `analytics.prediction_tasks`
- `analytics.prediction_results`
- `analytics.analysis_reports`
- 明细和宽表进入数据仓库 schema `dw.*`

核心 API：

- `GET /api/analytics/v1/metrics/operation-efficiency`
- `GET /api/analytics/v1/metrics/vehicle-efficiency`
- `POST /api/analytics/v1/predictions/throughput`
- `POST /api/analytics/v1/predictions/congestion`
- `GET /api/analytics/v1/reports`

事件：

- 输出：`PredictionCompleted`、`MetricSnapshotGenerated`
- 输入：`WorkOrderCompleted`、`VehicleEnteredPort`、`VehicleExitedPort`、`DeviceTelemetryReceived`

### dashboard-service

职责：

- 面向运营大屏聚合实时态势、效率态势、安全态势、设备态势。
- 提供低延迟查询接口和 WebSocket 推送。
- 不承载复杂业务逻辑，只聚合业务服务和分析服务结果。

核心实体：

- `DashboardLayout`、`DashboardWidget`、`RealtimeSnapshot`、`ScreenConfig`

数据库：

- `dashboard.layouts`
- `dashboard.widgets`
- `dashboard.screen_configs`
- 实时快照优先使用 Redis，不作为权威业务数据。

核心 API：

- `GET /api/dashboard/v1/cockpit/realtime`
- `GET /api/dashboard/v1/cockpit/efficiency`
- `GET /api/dashboard/v1/cockpit/safety`
- `GET /api/dashboard/v1/cockpit/equipment`
- `GET /api/dashboard/v1/ws/realtime`

事件：

- 输入：`MetricSnapshotGenerated`、`AiAlarmRaised`、`DeviceOnlineStatusChanged`、`VehicleEnteredPort`、`ShipArrived`

## 关键跨服务流程

### 车辆进港称重流程

```mermaid
sequenceDiagram
  participant Web as 预约端
  participant Dispatch as dispatch-service
  participant Iot as iot-access-service
  participant Operation as operation-service
  participant Billing as billing-service

  Web->>Dispatch: 创建车辆预约
  Dispatch-->>Dispatch: 生成排队号
  Iot->>Dispatch: 车牌识别事件
  Dispatch->>Iot: 请求开启道闸
  Iot->>Dispatch: 道闸开启回执
  Iot->>Dispatch: 地磅重量事件
  Dispatch->>Operation: 发布称重联动事件
  Operation-->>Operation: 生成作业计量
  Operation->>Billing: 发布结算数据
```

### 作业完成到计费流程

```mermaid
sequenceDiagram
  participant Operation as operation-service
  participant Sales as sales-service
  participant Billing as billing-service
  participant Integration as integration-service

  Operation->>Billing: SettlementDataGenerated
  Billing->>Sales: 查询合同和价格规则
  Billing-->>Billing: 生成费用项和结算单
  Billing->>Integration: 结算确认后推送财务
  Integration-->>Billing: 财务同步结果
```

## 服务拆分边界规则

- `master-data-service` 只维护基础资料，不承载调度和作业状态。
- `dispatch-service` 负责“人、车、船、泊位”的调度状态，不负责作业量核算。
- `operation-service` 负责作业计划、作业任务和作业计量，是计费数据的主要来源。
- `billing-service` 只消费合同、价格和作业计量结果，不直接修改作业数据。
- `analytics-service` 可以读取数据仓库和事件流，不反向修改业务服务权威数据。
- `dashboard-service` 只做聚合展示，不成为新的业务状态来源。
- `iot-access-service` 只负责设备接入和命令，不内置业务规则；是否开闸由 `dispatch-service` 决策。

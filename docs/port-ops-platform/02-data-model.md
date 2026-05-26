# 数据模型设计

本文定义港区智能运营协同平台的数据域、核心实体、关键表结构、事件模型和分析模型。目标是让 AI 在开发时能按数据域生成数据库迁移、实体类、API DTO 和测试数据。

## 数据域划分

```mermaid
flowchart LR
  master[主数据域] --> dispatch[调度域]
  master --> operation[作业域]
  master --> sales[销售域]
  dispatch --> operation
  operation --> billing[计费结算域]
  sales --> billing
  operation --> cost[成本域]
  iot[IoT设备域] --> dispatch
  iot --> operation
  video[视频AI域] --> operation
  operation --> analytics[分析域]
  billing --> analytics
  cost --> analytics
```

## 建模规范

通用字段：

- `id`：全局唯一 ID，建议使用 Snowflake 或 UUID。
- `tenant_id`：租户或港区主体 ID。
- `org_id`：组织 ID，用于数据权限。
- `created_at`、`created_by`、`updated_at`、`updated_by`。
- `deleted`：逻辑删除标识。
- `version`：乐观锁版本。
- `remark`：备注。

编码规范：

- 港区资源编码使用 `PORT-BERTH-001`、`YARD-A-001` 等可读编码。
- 业务单据编号使用 `{业务前缀}{yyyyMMdd}{序列号}`，例如 `WO202605250001`。
- 外部系统编码不直接作为主键，统一维护映射表。

状态规范：

- 状态枚举必须定义合法流转。
- 状态变更必须保留历史记录，关键业务不允许只覆盖当前状态。
- 计费、结算、账单、支付类状态必须记录操作人和确认时间。

## 主数据模型

### 港区资源

```sql
-- 港区
create table master.port_areas (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  code varchar(64) not null,
  name varchar(128) not null,
  address varchar(255),
  longitude decimal(12, 8),
  latitude decimal(12, 8),
  status varchar(32) not null,
  created_at timestamp not null,
  updated_at timestamp not null,
  unique (tenant_id, code)
);

-- 泊位
create table master.berths (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  port_area_id varchar(64) not null,
  code varchar(64) not null,
  name varchar(128) not null,
  berth_type varchar(32) not null,
  length_m decimal(10, 2),
  depth_m decimal(10, 2),
  max_dwt_ton decimal(14, 2),
  status varchar(32) not null,
  current_ship_id varchar(64),
  created_at timestamp not null,
  updated_at timestamp not null,
  unique (tenant_id, code)
);

-- 堆场和堆位
create table master.yards (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  port_area_id varchar(64) not null,
  code varchar(64) not null,
  name varchar(128) not null,
  yard_type varchar(32) not null,
  capacity_ton decimal(16, 2),
  used_capacity_ton decimal(16, 2) default 0,
  status varchar(32) not null,
  created_at timestamp not null,
  updated_at timestamp not null,
  unique (tenant_id, code)
);

create table master.stack_positions (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  yard_id varchar(64) not null,
  code varchar(64) not null,
  cargo_type_id varchar(64),
  capacity_ton decimal(16, 2),
  current_stock_ton decimal(16, 2) default 0,
  status varchar(32) not null,
  created_at timestamp not null,
  updated_at timestamp not null,
  unique (tenant_id, yard_id, code)
);
```

### 客户、船舶、车辆、设备

关键表：

- `master.customers`：货主、航运公司、车队、供应商、承运商。
- `master.ships`：船名、IMO、MMSI、船型、载重吨、船长、吃水。
- `master.vehicles`：车牌号、车辆类型、所属车队、司机信息、状态。
- `master.devices`：设备类型、协议类型、位置、所属区域、在线状态、业务绑定对象。
- `master.teams`：班组、成员、班次、外包标识。
- `master.cargo_types`：煤炭、矿石、粮食、集装箱等货种。

推荐字段：

```sql
create table master.devices (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  code varchar(64) not null,
  name varchar(128) not null,
  device_type varchar(32) not null,
  protocol_type varchar(32) not null,
  port_area_id varchar(64),
  bind_object_type varchar(32),
  bind_object_id varchar(64),
  ip_address varchar(64),
  status varchar(32) not null,
  online_status varchar(32) not null,
  last_online_at timestamp,
  created_at timestamp not null,
  updated_at timestamp not null,
  unique (tenant_id, code)
);
```

## 调度模型

### 车辆预约和排队

```sql
create table dispatch.vehicle_appointments (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  appointment_no varchar(64) not null,
  vehicle_id varchar(64) not null,
  plate_no varchar(32) not null,
  driver_name varchar(64),
  driver_phone varchar(32),
  customer_id varchar(64),
  cargo_type_id varchar(64),
  operation_type varchar(32) not null,
  planned_arrival_at timestamp not null,
  status varchar(32) not null,
  created_at timestamp not null,
  updated_at timestamp not null,
  unique (tenant_id, appointment_no)
);

create table dispatch.vehicle_queue_tickets (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  appointment_id varchar(64) not null,
  queue_no varchar(64) not null,
  queue_area_id varchar(64),
  priority int default 0,
  status varchar(32) not null,
  called_at timestamp,
  expired_at timestamp,
  created_at timestamp not null,
  updated_at timestamp not null
);
```

车辆预约状态：

- `CREATED`：已预约
- `QUEUED`：已排队
- `CALLED`：已叫号
- `ENTERED`：已入港
- `WEIGHED_IN`：已入场过磅
- `WORKING`：作业中
- `WEIGHED_OUT`：已出场过磅
- `EXITED`：已出港
- `CANCELLED`：已取消
- `EXCEPTION`：异常

### 船舶到港和泊位排程

```sql
create table dispatch.ship_arrivals (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  arrival_no varchar(64) not null,
  ship_id varchar(64) not null,
  mmsi varchar(32),
  cargo_type_id varchar(64),
  estimated_arrival_at timestamp,
  actual_arrival_at timestamp,
  estimated_departure_at timestamp,
  status varchar(32) not null,
  created_at timestamp not null,
  updated_at timestamp not null,
  unique (tenant_id, arrival_no)
);

create table dispatch.berth_schedules (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  ship_arrival_id varchar(64) not null,
  berth_id varchar(64) not null,
  planned_berthing_at timestamp not null,
  planned_departure_at timestamp,
  actual_berthing_at timestamp,
  actual_departure_at timestamp,
  schedule_status varchar(32) not null,
  conflict_flag boolean default false,
  created_at timestamp not null,
  updated_at timestamp not null
);
```

## 作业模型

### 作业计划

```sql
create table operation.operation_plans (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  plan_no varchar(64) not null,
  plan_type varchar(32) not null,
  ship_arrival_id varchar(64),
  customer_id varchar(64),
  cargo_type_id varchar(64),
  planned_quantity_ton decimal(16, 2),
  planned_start_at timestamp,
  planned_end_at timestamp,
  status varchar(32) not null,
  approval_status varchar(32) not null,
  created_at timestamp not null,
  updated_at timestamp not null,
  unique (tenant_id, plan_no)
);

create table operation.work_orders (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  work_order_no varchar(64) not null,
  operation_plan_id varchar(64) not null,
  work_order_type varchar(32) not null,
  berth_id varchar(64),
  yard_id varchar(64),
  stack_position_id varchar(64),
  team_id varchar(64),
  device_id varchar(64),
  planned_quantity_ton decimal(16, 2),
  actual_quantity_ton decimal(16, 2),
  status varchar(32) not null,
  started_at timestamp,
  completed_at timestamp,
  created_at timestamp not null,
  updated_at timestamp not null,
  unique (tenant_id, work_order_no)
);
```

作业工单状态：

- `CREATED`
- `ASSIGNED`
- `READY`
- `IN_PROGRESS`
- `PAUSED`
- `COMPLETED`
- `CANCELLED`
- `EXCEPTION`

### 计量和库存

```sql
create table operation.operation_measurements (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  measurement_no varchar(64) not null,
  work_order_id varchar(64),
  vehicle_appointment_id varchar(64),
  weighbridge_device_id varchar(64),
  gross_weight_ton decimal(16, 3),
  tare_weight_ton decimal(16, 3),
  net_weight_ton decimal(16, 3) not null,
  measured_at timestamp not null,
  status varchar(32) not null,
  settlement_flag boolean default false,
  created_at timestamp not null,
  updated_at timestamp not null,
  unique (tenant_id, measurement_no)
);

create table operation.inventory_movements (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  movement_no varchar(64) not null,
  movement_type varchar(32) not null,
  cargo_type_id varchar(64) not null,
  from_stack_position_id varchar(64),
  to_stack_position_id varchar(64),
  quantity_ton decimal(16, 3) not null,
  source_work_order_id varchar(64),
  occurred_at timestamp not null,
  created_at timestamp not null,
  updated_at timestamp not null
);
```

## IoT 与视频模型

### 设备事件和命令

```sql
create table iot.device_events (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  device_id varchar(64) not null,
  event_type varchar(64) not null,
  event_time timestamp not null,
  payload_json text not null,
  quality varchar(32),
  trace_id varchar(64),
  handled_flag boolean default false,
  created_at timestamp not null
);

create table iot.device_commands (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  command_no varchar(64) not null,
  device_id varchar(64) not null,
  command_type varchar(64) not null,
  command_payload_json text,
  status varchar(32) not null,
  requested_by varchar(64),
  requested_at timestamp not null,
  acknowledged_at timestamp,
  result_json text,
  created_at timestamp not null,
  updated_at timestamp not null,
  unique (tenant_id, command_no)
);
```

时序数据建议写入 TDengine：

```sql
create stable ts.device_telemetry (
  ts timestamp,
  metric_value double,
  quality nchar(16),
  payload nchar(1024)
) tags (
  tenant_id nchar(64),
  device_id nchar(64),
  metric_code nchar(64),
  device_type nchar(32)
);
```

### 视频 AI 告警

```sql
create table video.ai_alarms (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  alarm_no varchar(64) not null,
  camera_id varchar(64) not null,
  algorithm_code varchar(64) not null,
  alarm_type varchar(64) not null,
  confidence decimal(5, 4),
  snapshot_url varchar(512),
  video_clip_url varchar(512),
  location_desc varchar(255),
  alarm_time timestamp not null,
  severity varchar(32) not null,
  status varchar(32) not null,
  handled_by varchar(64),
  handled_at timestamp,
  handle_result varchar(255),
  created_at timestamp not null,
  updated_at timestamp not null,
  unique (tenant_id, alarm_no)
);
```

## 销售和合同模型

```sql
create table sales.contracts (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  contract_no varchar(64) not null,
  customer_id varchar(64) not null,
  contract_type varchar(32) not null,
  effective_start date not null,
  effective_end date not null,
  status varchar(32) not null,
  approval_status varchar(32) not null,
  created_at timestamp not null,
  updated_at timestamp not null,
  unique (tenant_id, contract_no)
);

create table sales.contract_price_rules (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  contract_id varchar(64) not null,
  fee_item_code varchar(64) not null,
  cargo_type_id varchar(64),
  billing_unit varchar(32) not null,
  pricing_model varchar(32) not null,
  unit_price decimal(16, 4),
  tier_rule_json text,
  minimum_amount decimal(16, 2),
  status varchar(32) not null,
  created_at timestamp not null,
  updated_at timestamp not null
);
```

价格模型：

- `FIXED_UNIT_PRICE`：固定单价
- `TIERED`：阶梯计费
- `PACKAGE`：包干价
- `TIME_BASED`：按时间计费
- `FORMULA`：公式计费

## 成本模型

```sql
create table cost.operation_costs (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  cost_no varchar(64) not null,
  work_order_id varchar(64),
  ship_arrival_id varchar(64),
  vehicle_appointment_id varchar(64),
  berth_id varchar(64),
  cost_type varchar(32) not null,
  amount decimal(16, 2) not null,
  quantity_ton decimal(16, 3),
  cost_per_ton decimal(16, 4),
  calculated_at timestamp not null,
  created_at timestamp not null,
  updated_at timestamp not null,
  unique (tenant_id, cost_no)
);

create table cost.energy_costs (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  device_id varchar(64),
  energy_type varchar(32) not null,
  consumption_value decimal(16, 4) not null,
  unit varchar(16) not null,
  unit_price decimal(16, 4),
  amount decimal(16, 2),
  carbon_emission_kg decimal(16, 4),
  occurred_at timestamp not null,
  created_at timestamp not null
);
```

## 计费结算模型

```sql
create table billing.charge_records (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  charge_no varchar(64) not null,
  source_type varchar(32) not null,
  source_id varchar(64) not null,
  customer_id varchar(64) not null,
  contract_id varchar(64),
  fee_item_code varchar(64) not null,
  billing_quantity decimal(16, 3),
  billing_unit varchar(32),
  unit_price decimal(16, 4),
  amount decimal(16, 2) not null,
  tax_rate decimal(8, 4),
  tax_amount decimal(16, 2),
  total_amount decimal(16, 2) not null,
  status varchar(32) not null,
  created_at timestamp not null,
  updated_at timestamp not null,
  unique (tenant_id, charge_no)
);

create table billing.settlement_statements (
  id varchar(64) primary key,
  tenant_id varchar(64) not null,
  statement_no varchar(64) not null,
  customer_id varchar(64) not null,
  statement_type varchar(32) not null,
  period_start date not null,
  period_end date not null,
  total_amount decimal(16, 2) not null,
  tax_amount decimal(16, 2),
  payable_amount decimal(16, 2) not null,
  status varchar(32) not null,
  confirmed_by varchar(64),
  confirmed_at timestamp,
  created_at timestamp not null,
  updated_at timestamp not null,
  unique (tenant_id, statement_no)
);
```

计费状态：

- `DRAFT`：草稿
- `CALCULATED`：已计费
- `STATEMENT_CREATED`：已生成结算单
- `CONFIRMED`：已确认
- `INVOICED`：已开票
- `PAID`：已支付
- `CANCELLED`：已作废

## 事件模型

标准事件 envelope：

```json
{
  "eventId": "evt_202605250001",
  "eventType": "WorkOrderCompleted",
  "tenantId": "tenant_001",
  "sourceService": "operation-service",
  "occurredAt": "2026-05-25T10:30:00+08:00",
  "traceId": "trace_001",
  "payload": {
    "workOrderId": "wo_001",
    "actualQuantityTon": 1200.5
  }
}
```

核心事件清单：

- 调度事件：`VehicleAppointmentCreated`、`VehicleCalled`、`VehicleEnteredPort`、`VehicleExitedPort`、`ShipArrived`、`BerthScheduled`
- 作业事件：`OperationPlanApproved`、`WorkOrderStarted`、`WorkOrderCompleted`、`OperationMeasured`、`InventoryChanged`
- 设备事件：`DeviceTelemetryReceived`、`DeviceOnlineStatusChanged`、`GateBarrierOpened`、`WeighbridgeWeightCaptured`、`AisPositionReceived`
- 视频事件：`AiAlarmRaised`、`AiAlarmHandled`、`VehicleCountDetected`、`SafetyViolationDetected`
- 经营事件：`ContractApproved`、`PriceRuleChanged`、`CustomerCreditChanged`
- 结算事件：`ChargeGenerated`、`SettlementStatementCreated`、`BillingStatementConfirmed`、`PaymentReceived`

## 数据仓库模型

建议分层：

- `ods`：外部系统和设备原始数据。
- `dwd`：清洗后的明细数据，如车辆进出明细、作业工单明细、称重明细。
- `dws`：主题汇总，如泊位效率、车辆效率、设备效率、客户贡献。
- `ads`：面向大屏和报表的应用数据集。

核心宽表：

- `dwd_vehicle_flow_detail`：车辆预约、排队、入闸、称重、作业、出闸全链路。
- `dwd_ship_operation_detail`：船舶到港、靠泊、装卸、离港全链路。
- `dwd_work_order_detail`：作业计划、工单、班组、设备、计量。
- `dws_operation_efficiency_daily`：日维度吞吐、装卸效率、设备效率。
- `dws_cost_profit_daily`：日维度收入、成本、毛利、单吨成本。
- `ads_cockpit_realtime`：运营大屏实时态势。

## 数据质量规则

- 主数据编码唯一率必须为 100%。
- 地磅净重不得小于 0，皮重和毛重异常必须进入异常队列。
- 同一车辆同一时间只能存在一个有效预约。
- 同一泊位同一时间不能存在两个有效靠泊计划。
- 计费记录必须能追溯到合同、价格规则和作业计量来源。
- AI 告警必须保留截图或视频片段地址，低置信度告警需要标记。
- 设备遥测数据必须记录数据质量，异常点不得直接参与关键结算。

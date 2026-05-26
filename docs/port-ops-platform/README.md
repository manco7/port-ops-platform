# 港区智能运营协同平台架构文档

本文档集面向“港区智能运营协同平台”的私有化建设与 AI 辅助开发落地，覆盖业务架构、服务边界、数据模型、系统集成、开发任务拆解与部署运维方案。

## 建设目标

平台定位为港区的统一运营协同底座，将港区生产调度、作业管理、IoT 设备、视频 AI、经营销售、成本管理和财务结算连接为一套闭环系统。

核心目标：

- 建立统一数据底座，打通 ERP、TOS、WMS、地磅、AIS、北斗、PLC、道闸、摄像头和环保设备。
- 建立港区实时调度能力，支撑车辆预约、排队叫号、道闸联动、地磅计量、船舶靠泊和泊位协同。
- 建立作业全流程管理能力，覆盖船舶计划、装卸作业、堆场作业、现场任务、计量统计和结算数据生成。
- 建立 AI 分析能力，支撑视频监管、效率分析、拥堵预测、吞吐预测、泊位占用预测和设备效率评估。
- 建立经营财务闭环，支撑客户、合同、货源、运价、成本、计费、账单、对账、支付和财务系统对接。
- 建立私有化可交付工程，兼容国产数据库、中间件、操作系统和内网部署要求。

## 业务能力地图

```mermaid
flowchart LR
  foundation[港区基础平台] --> dispatch[运营调度中心]
  foundation --> operation[作业管理中心]
  foundation --> iotVideo[IoT与视频中心]
  operation --> analytics[作业分析中心]
  dispatch --> cockpit[运营驾驶舱]
  iotVideo --> cockpit
  analytics --> cockpit
  operation --> sales[销售经营中心]
  operation --> cost[成本管理中心]
  sales --> billing[财务结算中心]
  cost --> billing
```

能力域说明：

- 港区基础平台：统一身份权限、组织、主数据、接口接入、设备接入、协议适配、事件总线。
- 运营调度中心：车辆调度、船舶协同调度、泊位状态、排队叫号、道闸车牌地磅联动。
- 作业管理中心：作业计划、装船卸船、堆场作业、出入库、现场任务、作业计量。
- IoT 与视频中心：设备在线监控、AI 视频识别、告警闭环、生产监管、安全监管。
- 作业分析中心：效率分析、运力测算、吞吐预测、拥堵预测、泊位占用预测。
- 运营大屏：实时态势、效率态势、安全态势、设备态势。
- 销售经营中心：客户、合同、货源、运价、经营分析。
- 成本管理中心：作业成本、设备成本、人工成本、能源成本和碳排放。
- 财务结算中心：自动计费、应收应付、分账、账单、财务对接、电子支付。

## 总体应用架构

```mermaid
flowchart TB
  subgraph edgeLayer [港区边缘层]
    DeviceGateway[设备边缘网关]
    VideoNode[视频AI边缘节点]
    ProtocolAdapter[协议适配器]
  end

  subgraph accessLayer [接入集成层]
    ApiGateway[统一API网关]
    IntegrationHub[系统集成中心]
    IotAccess[IoT接入服务]
    MessageBus[消息总线]
  end

  subgraph domainLayer [领域服务层]
    Identity[身份权限]
    MasterData[主数据]
    Dispatch[调度协同]
    Operation[作业管理]
    VideoAi[视频AI]
    Sales[销售经营]
    Cost[成本管理]
    Billing[计费结算]
  end

  subgraph intelligenceLayer [数据智能层]
    StreamCompute[实时计算]
    DataWarehouse[数据仓库]
    TimeSeries[时序库]
    AiModels[预测模型]
  end

  subgraph presentationLayer [应用展示层]
    AdminPortal[管理门户]
    MobilePda[移动端和PDA]
    BigScreen[运营大屏]
    OpenApi[开放API]
  end

  edgeLayer --> accessLayer
  accessLayer --> domainLayer
  accessLayer --> intelligenceLayer
  domainLayer --> intelligenceLayer
  domainLayer --> presentationLayer
  intelligenceLayer --> presentationLayer
```

## 技术架构原则

- 私有化优先：所有核心服务可在港区内网运行，不依赖公网 SaaS。
- 边缘自治：摄像头、PLC、道闸、地磅等设备先进入边缘网关，本地完成缓存、协议转换、断点续传和低延迟联动。
- 事件驱动：车辆入闸、称重完成、作业状态变更、AI 告警、计费生成均建模为业务事件。
- 服务自治：按业务域拆分服务，每个服务拥有自己的数据库 schema，避免跨服务直接读写表。
- 规则外置：计费规则、价格规则、告警规则、流程审批规则不硬编码，采用规则表、流程引擎或规则引擎配置。
- 算法解耦：视频识别和预测算法独立部署，通过结构化结果服务化输出。
- 国产化可替换：数据库、中间件、操作系统、容器平台均保留替代方案。
- 审计可追溯：关键业务、计费、权限、设备控制、接口同步均写审计日志。

## 推荐技术栈

| 层级 | 默认选型 | 国产化或私有化替代 |
| --- | --- | --- |
| 后端 | Java 21, Spring Boot 3, Spring Cloud Alibaba | OpenJDK 国产发行版, TongWeb, 东方通 |
| AI 服务 | Python, FastAPI, ONNX Runtime, Triton | Paddle Inference, MindSpore Lite |
| 前端 | Vue 3, TypeScript, Vite, Element Plus | 保持浏览器端技术栈 |
| 地图大屏 | ECharts, MapLibre, Cesium | 超图 iClient, GeoServer |
| 数据库 | PostgreSQL | 达梦, 人大金仓, openGauss |
| 时序库 | TDengine, TimescaleDB | TDengine 企业版 |
| 消息 | RocketMQ 或 Kafka | RocketMQ 国产生态更优 |
| MQTT | EMQX | EMQX 私有化版 |
| 缓存 | Redis | Tair, KeyDB, Redis 国产发行版 |
| 对象存储 | MinIO | 私有化对象存储或国产对象存储 |
| 流程 | Flowable 或 Camunda | Flowable 更便于私有化集成 |
| 部署 | Kubernetes, Helm | KubeSphere, Rancher, OpenShift 私有化 |
| 观测 | Prometheus, Grafana, Loki | 夜莺, SkyWalking, OpenTelemetry |

## 文档目录

- [01-service-boundaries.md](01-service-boundaries.md)：服务拆分、职责边界、核心实体、API 和事件边界。
- [02-data-model.md](02-data-model.md)：主数据、业务数据、IoT、视频 AI、经营财务和分析模型。
- [03-integration-spec.md](03-integration-spec.md)：ERP、TOS、WMS、地磅、AIS、北斗、PLC、道闸、摄像头、财务系统接入规范。
- [04-ai-development-backlog.md](04-ai-development-backlog.md)：AI 可执行的模块开发任务、验收标准和测试用例。
- [05-deployment-ops.md](05-deployment-ops.md)：私有化部署、网络分区、边缘节点、备份容灾、安全加固和运维监控。

## 工程落地建议

建议采用“先平台底座、再调度作业、再数据智能、最后经营财务深化”的路径，避免一开始将所有模块平铺开发。

推荐首期 MVP：

1. 身份权限、组织、菜单、审计日志。
2. 港区基础主数据：泊位、堆场、设备、车辆、船舶、客户、货种。
3. IoT 接入基础能力：MQTT、HTTP API、地磅、道闸、车牌识别。
4. 车辆预约、入闸、称重、出闸闭环。
5. 作业计划和作业任务基础闭环。
6. 驾驶舱实时态势基础版。

二期重点：

1. 船舶协同调度、AIS 地图、泊位排程。
2. 视频 AI 告警和安全监管闭环。
3. 计费结算规则和自动账单。
4. 成本分析、经营分析和预测模型。

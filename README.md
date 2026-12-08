# Embodied AI Academy · 具身智能交互式 WebGL 教学 PPT 平台

> **3Blue1Brown 视觉直觉 × Falstad / 逻辑分析仪实时仿真 × 交互式 WebGL Keynote**
>
> 在线交互体验：**https://sakurasoooo.github.io/embodied-ai-academy/**
>
> 面向具身智能与机器人系统学习者的开源交互式 WebGL 教学与自学课件平台（支持顶部下拉自由切换多门课程）。

---

## 已上线课程 01 · OSU ENGR 201 / 202 / 203 电气基础实战（12 页）

直达链接：`#course=osu-engr-201-203&slide=1`

对照俄勒冈州立大学（Oregon State University）**ENGR 201 / 202 / 203** 官方核心知识点，将电路与信号数学映射到自主移动机器人配电、传感器信号调理、RS-485 通信与工业电气隔离等典型工程问题：

| 页码 | 科目 | 主题 | 3D WebGL 交互实验 |
| :---: | :---: | :--- | :--- |
| 01 | Overview | 具身智能的“电世界” | 3D 移动机器人透视模型，点击定位 201/202/203 子系统 |
| 02 | ENGR 201 | 电压、电流、功率与欧姆定律 | 动态四色环电阻 + 电子流粒子 + 超过 `0.25W` 过热烧毁告警 |
| 03 | ENGR 201 | KCL & KVL：电路拓扑的图论本质 | 3D 双支路节点电势高度柱与电流自动分流可视化 |
| 04 | ENGR 201 | 分压器、负载效应与戴维南等效 | 一键切换「原电路 ↔ 戴维南等效黑盒」，观测 ADC 输入阻抗坍塌 |
| 05 | ENGR 201 | 光耦隔离与干接点：电气安全边界 | 24V 负载侧 / 光耦隔离带 / 3.3V MCU 侧 + **MCU 断电故障注入** |
| 06 | ENGR 201 | 运算放大器（Op-Amp）与信号调理 | 3D DIP-8 运放虚短演示 + 实时示波器增益放大与电源轨削波 |
| 07 | ENGR 202 | 正弦稳态与相量（Phasor） | 3D 复平面旋转向量实时投影正弦波，切换 R/L/C 观测 `±90°` 相差 |
| 08 | ENGR 202 | 无源 RC 滤波器与波特图（Bode Plot） | 低通/高通切换 + 含噪/滤波双通道荧光示波器 + 实时幅频/相频波特图 |
| 09 | ENGR 203 | 一阶 RC 瞬态与时间常数 `τ` | 3D 电容电荷板充放电 + `1τ (63.2%)` / `5τ (99.3%)` 阶跃响应 |
| 10 | ENGR 203 | 电感瞬态与续流二极管 | 3D 线圈磁场塌缩 + **一键拔掉续流二极管触发高压反峰击穿演示** |
| 11 | ENGR 203 | 二阶 RLC、拉普拉斯 `s` 平面与阻尼比 `ζ` | 3D `s` 平面极点地形联动时域振铃波形（总线终端电阻与 PID 控制桥梁） |
| 12 | Capstone | 工程排障通关自测与路线图 | 6 道嵌入式与机器人硬件排障测验，实时判分与错题跳回实验页 |

---

## 已上线课程 02 · UCB EECS 149 / CMU 18-649 信息物理系统与分布式嵌入式状态机（12 页）

直达链接：`#course=ucb-eecs-149&slide=1`

融合加州大学伯克利分校 **EECS 149**（Lee & Seshia《Introduction to Embedded Systems: A CPS Approach》）与卡内基梅隆大学 **CMU 18-649**（Philip Koopman 分布式嵌入式系统）精华，覆盖状态机建模、混成制动、实时调度、CAN 仲裁、多任务看门狗与 LTL 形式化验证：

| 页码 | 科目 | 主题 | 3D WebGL 交互实验与逻辑分析仪 |
| :---: | :---: | :--- | :--- |
| 01 | Overview | 信息物理系统（CPS）全景 | 3D 闭环 CPS 架构台（物理执行层 ↔ RTOS 实时核 ↔ 分布式节点） |
| 02 | EECS 149 | 扩展与层次状态机（HSM） | 3D 物理双开轿厢门 + 嵌套超状态节点，实操光幕阻挡与消防一键抢占 |
| 03 | EECS 149 | 混成系统（Hybrid Systems）制动模型 | 3D 机器人制动跑道 + 实时距离/速度曲线，拖动延迟 `τ_delay` 观察碰撞临界 |
| 04 | EECS 149 | 并发模型：中断（ISR）与环形队列解耦 | 3D 无锁 RingBuffer 旋转队列 vs 臃肿 ISR 阻塞丢帧时序对比 |
| 05 | RTOS / Sched | 实时调度理论：RMS vs EDF | 3D 周期任务利用率柱 + 24ms RTOS 甘特图（`U=95.8%` 下 RMS 超时 vs EDF 零错失） |
| 06 | RTOS / Sched | 优先级反转与优先级继承（PIP） | 3D 互斥锁晶体争夺舞台 + 三通道甘特图，一键开启 PIP 消除火星探路者式阻塞 |
| 07 | CMU 18-649 | CAN 总线非破坏性逐位仲裁 | 3D 双端 120Ω 差分 CAN 总线 + 11-bit 逻辑分析仪，实时定位 `LOST` 退让位 |
| 08 | CMU 18-649 | 事件触发 vs 时间触发心跳租约（Lease） | 丢弃 `STOP` 帧对比：事件触发电机失控常转 vs 时间触发租约到期自动刹停 |
| 09 | CMU 18-649 | 多任务看门狗与心跳位图架构 | 3D 硬件 IWDG 核心 + 3 任务心跳 AND 门，对比中断假喂狗 vs 位图硬复位 |
| 10 | CMU 18-649 | 弱网 MQTT 5.0 影子与指数退避防风暴 | 3D Reported/Desired 影子双球 + 20 秒重连冲击直方图（固定重试 vs Full Jitter） |
| 11 | EECS 149 | 时序逻辑（LTL）与安全不变量模型检验 | 3D 可达状态晶格与防护盾，注入传感器毛刺漏洞实时生成 `t2` 违规反例轨迹 |
| 12 | Capstone | CPS 与分布式嵌入式通关自测 | 6 道综合排障测验，即时判分、解析与跨课程路线图直达切换 |

---

## 已上线课程 03 · ROS 2 & DDS Internals 系统架构、源码解析与实时性难题（12 页）

直达链接：`#course=ros2-dds-internals&slide=1`

逐层剖开 Open Robotics **ROS 2（`rclcpp → rcl → rosidl → rmw`）** 与 **OMG DDS / RTPS（CycloneDDS / Fast DDS）** 源码级设计哲学，右侧内置「实验参数控制台 ↔ C/C++ 核心源码」双标签透视，并直面 ROS 2 社区至今仍未彻底解决的三大底层痛点（硬实时长尾抖动、变长非 POD 伪零拷贝、Wi-Fi 组播发现风暴与 `rmw_zenoh`）：

| 页码 | 科目 | 主题 | 3D WebGL 交互实验与分析仪 |
| :---: | :---: | :--- | :--- |
| 01 | Overview | 从 ROS 1 到 ROS 2：五层中间件解耦 | 3D 五层架构协议塔，点击高亮 `rclcpp / rcl / rmw / DDS / Zenoh` ABI 边界 |
| 02 | ROS 2 Arch | `publish()` 到 `take()` 调用栈与类型擦除 | 3D 反射管线 + 示波器对比 CycloneDDS 惰性 `serdata` 与立即 CDR 序列化延迟 |
| 03 | ROS 2 Arch | Executor 源码：WaitSet 饥饿 vs EventsExecutor | 3D 队列积压 + 24ms 甘特图复现高频 Timer 100% 饿死订阅，一键切换 FIFO 消除饥饿 |
| 04 | ROS 2 Arch | `CallbackGroup` 并发锁与进程内零拷贝池 | 对比 `MutuallyExclusive` 同步调 Service 死锁、`Reentrant` 与 `unique_ptr` 零拷贝池 |
| 05 | DDS Core | DDS 设计哲学：DCPS 全局数据空间 | 3D `@key` 实例透明数据空间 + 故障注入 `NO_WRITERS` 与 `TransientLocal` 晚加入同步 |
| 06 | DDS Core | RTPS 线协议与 SPDP / SEDP 两阶段发现 | 3D 全连接发现网 + 缩放曲线对比 `DDS O(N²)`、`Discovery Server` 与 `rmw_zenoh` |
| 07 | DDS Core | `WriterHistoryCache` 与 `HEARTBEAT/ACKNACK` | 3D 历史缓存槽位 + RTPS 线序甘特图，注入 `Seq #3` 丢包对比精准重传、过早淘汰 `GAP` 与 `KEEP_ALL` 反压 |
| 08 | DDS Core | QoS 正交契约与 RxO 偏序匹配源码 | 自由组合 Writer/Reader 策略，实时观测 `QOS_INCOMPATIBLE` 静默隔离盾与诊断原因 |
| 09 | Real-Time | 未解难题 ①：硬实时链路断裂与跨层优先级反转 | 逐项开关 `PREEMPT_RT`、`mlockall`、DDS `SCHED_FIFO` 与回调组隔离，观测直方图 `p99.9` 收敛至 `<200μs` |
| 10 | Real-Time | 未解难题 ②：变长非 POD 伪零拷贝与 RMW 碎片化 | 对比传统 4 次拷贝、同进程 `unique_ptr` 与 Iceoryx SHM，亲测 `PointCloud2 (vector)` 触发非 POD 退化 |
| 11 | Real-Time | 未解难题 ③：Wi-Fi 发现风暴与 `rmw_zenoh` 演进 | 切换 DDS 组播全网洪泛、Discovery Server 与 `zenohd` 单播路由，观测 Wi-Fi 信道占用直方图骤降 |
| 12 | Capstone | ROS 2 & DDS 架构师通关自测 | 6 道真实源码排障自测，错题一键回跳对应 3D 实验页与源码面板 |

---

## 技术栈

- **框架**：React 19 + TypeScript + Vite 6 + Tailwind CSS v4
- **3D WebGL 引擎**：Three.js + `@react-three/fiber` v9 + `@react-three/drei` v10（纯 WebGL CanvasTexture 精灵标签，零 DOM Portal 穿模与卸载报错）
- **实时仪器**：自研 60fps Canvas 2D 荧光示波器 / 波特图 / RTOS 甘特图 / CAN 11-bit 逻辑分析仪 / LTL 轨迹仪
- **数学渲染**：KaTeX 动态实时公式
- **测试**：Vitest 纯物理、CPS 与 ROS 2 / DDS 仿真求解引擎单元测试（30/30 全覆盖）

## 本地运行

```bash
pnpm install
pnpm dev
```

运行全部单元测试与生产构建：

```bash
pnpm test -- --run
pnpm build
```

## 演示快捷键

- `←` / `→` 或 `Space`：上一页 / 下一页
- `O`：打开/关闭当前课程 12 页幻灯片缩略图概览网格
- `N`：打开/关闭自学精读笔记抽屉
- `R`：重置当前页 3D 视角与实验参数
- `F`：全屏演示模式

## 后续课程路线图（CourseRegistry 扩展架构）

- [x] **Course 01**: OSU `ENGR 201 / 202 / 203` — 电气基础、模拟滤波与动态瞬态（已上线）
- [x] **Course 02**: UCB `EECS 149` & CMU `18-649` — 信息物理系统（CPS）与分布式嵌入式状态机（已上线）
- [x] **Course 03**: `ROS 2 & DDS Internals` — ROS 2 系统架构、OMG DDS 源码剖析与硬实时/零拷贝/Zenoh 难题（已上线）
- [ ] **Course 04**: OSU `ECE 322 / 473` — 半导体器件、MCU 外设与 RS-485/Modbus 工业总线
- [ ] **Course 05**: Stanford `AA 274A` & UMich `ROB 530` — ROS 2 自主移动机器人定位、SLAM 与运动控制
- [ ] **Course 06**: CMU `16-891` & Open-RMF — 多机器人规划协同（MAPF）与集群调度

import type { QuizQuestion, SlideDefinition } from '../../types/course';

export const EECS149_SLIDES: SlideDefinition[] = [
  {
    id: 'cps-overview',
    index: 1,
    courseTag: 'Overview',
    title: '信息物理系统（CPS）全景：当离散软件遇上连续物理',
    subtitle: '融合 UC Berkeley EECS 149 与 CMU 18-649：在时间约束、并发干扰与网络丢包中守护物理安全',
    keyTakeaways: [
      'EECS 149（CPS 建模与验证）：用层次状态机（HSM）、混成自动机与时序逻辑（LTL）精确描述软硬件闭环行为。',
      'RTOS 实时调度：掌握 RMS / EDF 可调度性定理与优先级继承，杜绝任务死锁与截止期错失。',
      'CMU 18-649（分布式嵌入式系统）：攻克 CAN 逐位仲裁、时间触发心跳租约、多任务看门狗与弱网影子同步。',
    ],
    engineeringLink: {
      badge: '经典课程体系',
      title: '点击左侧 3D 闭环架构或下方按钮，切换高亮三大核心域',
      summary:
        'CMU 18-649 整学期的标志性大作业就是构建一套多节点分布式电梯控制系统；与移动机器人一样，它们的核心挑战都在“实时性、确定性与容错”。',
    },
    studyNotes: {
      softwareAnalogy:
        '普通后端服务延迟 500ms 只是多转半秒菊花；在信息物理系统（CPS）里，时间本身是正确性的一部分——晚到 200ms 的制动指令等价于错误结果。',
      osuReference: 'UCB EECS 149 (Lee & Seshia Ch.1–15) · CMU 18-649 (Koopman Distributed Embedded Systems)',
      pitfallWarning:
        '切忌把多节点硬件系统当成同步单线程脚本：传感器采样抖动、总线仲裁延迟、中断抢占与数据包丢失会同时叠加出现。',
    },
    cameraPosition: [5.4, 3.4, 6.0],
    cameraTarget: [0, 0.35, 0],
  },
  {
    id: 'hsm-statechart',
    index: 2,
    courseTag: 'EECS 149',
    title: '扩展与层次状态机（HSM）：消灭状态爆炸',
    subtitle: '用守卫变量（Guard）与超状态（Superstate）把失控的 if-else 变成可验证的状态图',
    keyTakeaways: [
      '扩展状态机（EFSM）引入计时器与计数器变量（如驻留时间 dwell、防夹重开次数），避免纯 FSM 状态数指数爆炸。',
      '层次状态机（HSM）把正常业务态打包进“正常运行超状态”，消防/急停只需一条超状态抢占弧即可覆盖全部子状态。',
      '操作下方事件按钮（开门、光幕阻挡、推进计时、触发紧急抢占），观察 3D 轿厢门与立体状态节点的实时迁移！',
    ],
    engineeringLink: {
      badge: '工程案例 · 电梯门控',
      title: '分布式电梯门机与机器人舱门为什么不能用扁平流程图写？',
      summary:
        '门机涉及正常开关、光幕防夹重开、超时关门、检修和紧急迫降；采用层次状态机后，每个状态具备显式进入动作与退出超时，彻底消除“门卡在半开死循环”。',
    },
    studyNotes: {
      softwareAnalogy:
        '层次状态机类似面向对象里的继承 + 全局异常捕获（try/catch）：超状态的紧急跳转弧就像顶层 catch 块，无需在每个子状态重复写 10 遍急停判断。',
      osuReference: 'Lee & Seshia Ch.3 (Discrete Dynamics) & Ch.5 (Hierarchical FSM) · CMU 18-649 Statecharts',
      pitfallWarning:
        '状态机设计务必检查两条完整度：1) 每个非终态都必须有超时退路；2) 同一个状态下互斥守卫条件不得同时为真（避免非确定性冲突）。',
    },
    cameraPosition: [0.3, 3.5, 6.8],
    cameraTarget: [0, 0.25, 0],
  },
  {
    id: 'hybrid-braking',
    index: 3,
    courseTag: 'EECS 149',
    title: '混成系统（Hybrid Systems）：连续动力学 × 离散模态',
    subtitle: '物理世界按微分方程连续演化，软件按控制周期离散跳变——两者交汇处决定安全边界',
    keyTakeaways: [
      '混成自动机在每个离散模态（CRUISE / BRAKING / STOPPED）内部运行连续微分方程 dv/dt = -a，满足守卫条件时瞬间切换模态。',
      '传感采样 + 网络传输总延迟 τ_delay 会在真正减速前白白吃掉一段空跑距离 v₀·τ_delay，使安全可达集急剧收缩。',
      '拖动初速度 v₀ 与检测延迟 τ_delay，观察 3D 移动机器人制动跑道与下方距离/速度曲线何时越过碰撞红线！',
    ],
    engineeringLink: {
      badge: '工程案例 · 移动机器人',
      title: '移动配送机器人走廊急停的距离预算与滞回防抖',
      summary:
        '若激光雷达建图、ROS 2 节点通信与底层电机指令累计延迟 300ms，2.0m/s 行驶的机器人光反应阶段就滑行 0.6m；工程上还需给模态切换加滞回带（Hysteresis）防止 Zeno 高频抖振。',
    },
    studyNotes: {
      softwareAnalogy:
        '混成系统就像“带物理引擎的有限状态机”：状态决定当前激活哪条物理微分公式，而物理量越过阈值又反过来触发离散状态迁移。',
      osuReference: 'Lee & Seshia Ch.4 (Hybrid Systems, Modal Models & Zeno Behavior)',
      pitfallWarning:
        '如果模式切换阈值没有滞回区间（例如速度 > 1.0 刹车、< 1.0 加速），传感器微小噪声会让执行器在一秒内切上百次，产生破坏性的 Zeno 抖振。',
    },
    hasScope: true,
    cameraPosition: [0.2, 3.0, 6.6],
    cameraTarget: [0, 0.1, 0],
  },
  {
    id: 'isr-concurrency',
    index: 4,
    courseTag: 'EECS 149',
    title: '并发计算模型：轮询、中断（ISR）与环形队列解耦',
    subtitle: '硬实时铁律：硬件中断服务函数只做微秒级入队，耗时解析全部交给后台工作线程',
    keyTakeaways: [
      '在硬件中断（ISR）中直接跑协议解析、JSON 反序列化或延时等待，会长时间屏蔽同级与低级中断，造成严重抖动与丢帧。',
      '经典 Top-Half / Bottom-Half 解耦：极简 ISR（~20μs）只把原始字节搬入无锁环形缓冲（RingBuffer），随后立即退出。',
      '一键切换「臃肿 ISR」与「极简 ISR + 环形队列」，观察 3D 缓冲环如何平滑吸收高频突发帧！',
    ],
    engineeringLink: {
      badge: '工程案例 · 串口/CAN 接收',
      title: '为什么串口/Modbus 帧接收不能在中断里直接跑业务状态机？',
      summary:
        '在 115200bps 串口或 500kbps CAN 高负载下，每毫秒都有新帧到达；把解析塞进 ISR 会阻塞电机编码器定时中断与系统节拍，导致控制周期飘移甚至看门狗复位。',
    },
    studyNotes: {
      softwareAnalogy:
        '极简 ISR + RingBuffer 正是高并发后端里的“网卡中断 + 生产者/消费者无锁队列（Disruptor）”在微控制器上的微型化身。',
      osuReference: 'Lee & Seshia Ch.10 (Interrupts & I/O) & Ch.11 (Multitasking & Race Conditions)',
      pitfallWarning:
        '单生产者（ISR）单消费者（主循环）环形缓冲区可以无锁安全运行，但读写索引必须声明为 volatile/atomic 并保证内存可见性。',
    },
    hasScope: true,
    cameraPosition: [0, 3.2, 6.4],
    cameraTarget: [0, 0.15, 0],
  },
  {
    id: 'rms-edf',
    index: 5,
    courseTag: 'RTOS / Sched',
    title: '实时调度理论：RMS 速率单调与 EDF 最早截止期优先',
    subtitle: 'CPU 利用率没到 100% 为何照样错过截止期？用刘-莱兰（Liu & Layland）定理看透实时调度',
    keyTakeaways: [
      'RMS（Rate Monotonic Scheduling）：固定优先级策略，周期越短的任务优先级越高；n=3 时充分可调度上限 U_lub ≈ 78.0%。',
      'EDF（Earliest Deadline First）：动态优先级策略，谁的绝对截止期最近谁先跑，单核理论可调度利用率上限高达 100%！',
      '在下方默认 U = 95.8% 的三任务场景中，一键切换 RMS ↔ EDF，亲眼看 RMS 在 t=12ms 错失截止期（MISS!）而 EDF 零错失！',
    ],
    engineeringLink: {
      badge: '工程案例 · 机器人多任务',
      title: '电机 1kHz 控制环、100Hz 状态机与 10Hz 遥测的优先级排序',
      summary:
        '按 RMS 原则，周期最短的底层速度/力矩环必须拿最高优先级，其次是运动状态机，周期最长的云端日志上报放最低优先级；同时工程上保留 ≥ 25% CPU 裕量应对中断突发。',
    },
    studyNotes: {
      softwareAnalogy:
        'RMS 像静态线程优先级（配置简单、过载时高优任务依然保活），EDF 像动态优先级队列（利用率拉满，但一旦总负载超过 100% 可能引发连锁多米诺雪崩）。',
      osuReference: 'Lee & Seshia Ch.12 (Scheduling: RMS & EDF) · CMU 18-649 Real-Time Scheduling Analysis',
      pitfallWarning:
        'RMS 理论前提是任务相互独立且无阻塞——如果高优任务和低优任务共用了一把互斥锁，下一节的“优先级反转”就会瞬间打破可调度性保证！',
    },
    hasScope: true,
    cameraPosition: [0.3, 3.4, 6.6],
    cameraTarget: [0, 0.25, 0],
  },
  {
    id: 'priority-inversion',
    index: 6,
    courseTag: 'RTOS / Sched',
    title: '优先级反转与优先级继承（Priority Inheritance）',
    subtitle: '复现“火星探路者号”经典重启事故：中优先级无关任务如何活活饿死高优先级控制任务',
    keyTakeaways: [
      '当低优任务 T_L 持有共享总线互斥锁，高优任务 T_H 等待该锁时，若中优无关任务 T_M 抢占了 T_L，就会导致 T_H 被无限期拖延（无界优先级反转）。',
      '优先级继承协议（PIP）：当 T_H 因等待 T_L 的锁而阻塞时，RTOS 临时把 T_L 的有效优先级拔高到与 T_H 相同，阻止 T_M 插队抢占。',
      '一键开启「优先级继承协议」，观察 3D 金色继承光环托起 T_L，下方甘特图中 T_H 瞬间提前 5 个节拍并在截止期前完成！',
    ],
    engineeringLink: {
      badge: '工程案例 · 火星探路者',
      title: '共享 I²C/SPI 传感总线上的日志任务卡死急停控制环',
      summary:
        '1997 年 NASA 火星探路者号正因气象任务（低优）与总线管理（高优）共享互斥锁被通信任务（中优）插队，触发看门狗反复重启——开启 FreeRTOS Mutex 的 Priority Inheritance 即可根治。',
    },
    studyNotes: {
      softwareAnalogy:
        '就像急诊医生（高优）在等实习生（低优）交出手术室钥匙，结果走廊里路人甲（中优）拉着实习生聊了半小时天——优先级继承就是给实习生临时发一张“急诊通行证”。',
      osuReference: 'Lee & Seshia Ch.12.4 (Priority Inversion & Inheritance / Priority Ceiling Protocol)',
      pitfallWarning:
        'FreeRTOS 中二值信号量（Binary Semaphore）不带优先级继承！保护共享外设资源必须使用专门的 `xSemaphoreCreateMutex()`。',
    },
    hasScope: true,
    cameraPosition: [0, 3.5, 6.6],
    cameraTarget: [0, 0.2, 0],
  },
  {
    id: 'can-arbitration',
    index: 7,
    courseTag: 'CMU 18-649',
    title: 'CAN 总线非破坏性逐位仲裁（Bitwise Arbitration）',
    subtitle: '没有主控轮询也能多节点同时发帧不冲突：靠物理层“线与（0 显性覆盖 1 隐性）”实现零损耗抢占',
    keyTakeaways: [
      'CAN 差分总线在物理层呈现“线与”特性：显性位（Dominant 0）永远覆盖隐性位（Recessive 1）。',
      '多节点同时发送 11-bit ID 时，逐位回读总线电平：谁先发出 1 却读到总线是 0，立刻无损退让转为接收态，ID 数值最小者零延迟胜出！',
      '拖动三个节点的 CAN ID 数值，观察下方 11-bit 逻辑分析仪中退让位（LOST）如何随最高差异位实时移动！',
    ],
    engineeringLink: {
      badge: '工程案例 · 分布式井道/底盘',
      title: '为什么电梯多节点与机器人底盘总线偏爱 CAN 而非普通串口？',
      summary:
        '把急停/门锁告警分配极低 ID（如 0x080），底盘速度指令用中等 ID（0x1A4），温度遥测用高 ID（0x3F0）——即便总线满载，急停帧也能在微秒级无碰撞赢得仲裁。',
    },
    studyNotes: {
      softwareAnalogy:
        '以太网早期的 CSMA/CD 碰撞后双方帧全毁重发；CAN 的 CSMA/AMP（按优先级非破坏仲裁）则保证每轮竞争中最高优先级帧 100% 原封不动直达终点。',
      osuReference: 'CMU 18-649 Embedded Networks & CAN Bus Message Dictionaries · Koopman Lectures',
      pitfallWarning:
        'CAN 总线两端物理上必须各挂一颗 120Ω 终端电阻（并联等效 60Ω），且任意两个节点绝不允许分配相同的报文 ID，否则仲裁无法分出胜负将触发总线错误帧。',
    },
    hasScope: true,
    cameraPosition: [0, 3.2, 6.7],
    cameraTarget: [0, 0.15, 0],
  },
  {
    id: 'time-triggered-lease',
    index: 8,
    courseTag: 'CMU 18-649',
    title: '事件触发 vs 时间触发（TT）：丢包下的系统韧性',
    subtitle: '只发一次“停止”命令极其危险！工业分布式控制靠周期性心跳租约（Lease）实现断联自动停机',
    keyTakeaways: [
      '纯事件触发（Event-Triggered）：只在状态变化时发一条 `START` 或 `STOP` 报文；一旦那条 `STOP` 帧在网络中丢失，执行器将永远保持运行失控！',
      '时间触发（Time-Triggered）周期租约：控制端周期广播目标状态，执行端维持倒计时租约（Lease）；一旦丢包超时未续约，本地自动归零停机。',
      '点击「注入丢包：丢弃 STOP 停止帧」并在两种架构间切换，观察 3D 轮毂电机与下方速度曲线的生死之差！',
    ],
    engineeringLink: {
      badge: '工程案例 · ROS 2 / 分布式节点',
      title: '为什么 ROS 2 `cmd_vel` 与电梯分布式驱动节点必须设置周期超时归零？',
      summary:
        '底盘控制板通常要求上位机至少每 100ms 发一次速度帧；若 Wi-Fi 抖动、上位机卡死或 CAN 断线超过 300ms，底层固件无需等任何“停车指令”就会自动刹停。',
    },
    studyNotes: {
      softwareAnalogy:
        '事件触发类似无 TTL 的分布式锁（客户端崩溃锁永不释放）；时间触发租约则是带 TTL 的 Lease / Raft 心跳——沉默本身就是一条明确的安全信号。',
      osuReference: 'CMU 18-649 Time-Triggered vs Event-Triggered Distributed Control Architectures',
      pitfallWarning:
        '不要天真地依赖 TCP 重传解决实时控制丢包！网络卡顿 3 秒后突然涌入一堆过期的旧速度指令，反而会让机器人猛冲。实时控制宁可丢弃旧帧+租约停机。',
    },
    hasScope: true,
    cameraPosition: [0, 3.1, 6.3],
    cameraTarget: [0, 0.1, 0],
  },
  {
    id: 'watchdog-bitmap',
    index: 9,
    courseTag: 'CMU 18-649',
    title: '多任务看门狗（Watchdog）与心跳位图架构',
    subtitle: '最隐蔽的固件反模式：在定时器中断里无脑喂狗——业务线程全死锁了设备却永远不重启',
    keyTakeaways: [
      '硬件看门狗（IWDG/WWDG）是独立时钟驱动的倒计时器：规定时间内不喂狗就硬拉复位引脚，强制系统回到已知安全初态。',
      '反模式：在硬件定时器 ISR 中喂狗。只要中断没崩，哪怕通信线程或状态机早已死锁，看门狗仍被不断喂饱，形成“僵尸在线”。',
      '正确架构：每个关键任务独立置位自己的心跳 Bit（IO / FSM / Comm），只有当位图满足 `mask == 0b111` 才喂狗并清零；点击「锁死通信任务」对比两种策略！',
    ],
    engineeringLink: {
      badge: '工程案例 · 嵌入式固件可靠性',
      title: '三任务心跳位图 + 复位原因寄存器（RCC_CSR）排障闭环',
      summary:
        '工业固件中将 IO 扫描、状态机和网络通信分为 3 个任务；任意任务卡死超过 500ms 硬件看门狗立刻触发复位，并在重启后读取复位标志位与最后挂起任务号写入 Flash 供远程拉取。',
    },
    studyNotes: {
      softwareAnalogy:
        '中断喂狗就像只检测容器进程 PID 是否存在的假探针；任务位图看门狗才是覆盖全链路的深度 Health Check（同时验证业务线程与通信线程真实进展）。',
      osuReference: 'CMU 18-649 / 18-348 Koopman Lectures: Watchdog Timers & Robust Boot Recovery',
      pitfallWarning:
        '喂狗周期务必留足最坏执行时间余量，且看门狗硬件时钟应选独立低速内部振荡器（LSI），防止主晶振停振连带看门狗一起停摆。',
    },
    hasScope: true,
    cameraPosition: [0.3, 3.9, 7.1],
    cameraTarget: [0, 0.2, 0],
  },
  {
    id: 'mqtt-shadow-backoff',
    index: 10,
    courseTag: 'CMU 18-649',
    title: '弱网端云通信：MQTT 5.0 设备影子与退避防风暴',
    subtitle: '地下室与电梯井道信号时断时续：用 Desired/Reported 影子与抖动指数退避守住集群稳定性',
    keyTakeaways: [
      '设备影子（Device Shadow）把云端期望状态（Desired）与设备实测状态（Reported）解耦，天然解决弱网期间“下发成功但设备未执行”的状态漂移。',
      '断网恢复瞬间若百台设备采用固定 2 秒重试，全部请求将在同一秒撞击 Broker 引发重连雪崩（Thundering Herd）；引入指数退避 + 随机抖动（Full Jitter）即可瞬间削峰填谷。',
      '一键切换「固定间隔重试」与「指数退避 + Full Jitter」，观察下方 20 秒重连负载柱状图与 Broker 容量红线！',
    ],
    engineeringLink: {
      badge: '工程案例 · 弱网设备接入',
      title: '井道 4G 信号盲区后的本地环形缓存补传与幂等去重',
      summary:
        '断网期间设备侧将关键状态事件带单调递增序号 `seq` 写入 Flash 环形缓存；恢复连接后按指数退避平滑上线、同步影子 Delta，并由云端按 `(deviceId, seq)` 幂等去重。',
    },
    studyNotes: {
      softwareAnalogy:
        'Device Shadow 就是物联网版的声明式状态协调（类似 Kubernetes Desired State vs Actual State Controller），而 `seq` 幂等去重对应分布式消息队列的 Exactly-Once 消费语义。',
      osuReference: 'Distributed CPS Networking · AWS IoT Device Shadow & MQTT 5.0 Backoff Architecture',
      pitfallWarning:
        '指数退避如果不加随机抖动（Jitter），只是把第一次风暴整齐地平移到 2s、4s、8s 再次同时撞击服务器！必须叠加随机化区间 `[0, min(cap, base·2^k)]`。',
    },
    hasScope: true,
    cameraPosition: [0, 3.3, 6.6],
    cameraTarget: [0, 0.15, 0],
  },
  {
    id: 'ltl-verification',
    index: 11,
    courseTag: 'EECS 149',
    title: '时序逻辑（LTL）与安全不变量模型检验',
    subtitle: '测试只能证明 Bug 存在，形式化模型检验（Model Checking）能穷举状态空间证明安全不变量永不违背',
    keyTakeaways: [
      '线性时序逻辑（LTL）用严谨符号表达时间需求：安全性（Safety）G ¬(moving ∧ doorOpen) 表示“永远不能开门走车”；活性（Liveness）G(req → F served) 表示“有请求终将响应”。',
      '模型检验器通过可达性搜索遍历全部离散状态；若存在哪怕一条隐蔽路径能闯入红色禁止态，它会直接吐出最短反例轨迹（Counterexample）。',
      '点击「注入门锁传感器毛刺漏洞」，亲眼看 3D 状态晶格中的红色反例路径击穿防护盾并定位到 t2 违规步骤！',
    ],
    engineeringLink: {
      badge: '工程案例 · 形式化安全验证',
      title: 'CMU 18-649 分布式电梯验证：不靠祈祷，靠不变量证明',
      summary:
        '当电梯轿厢门控、厅门锁与驱动节点分布在 CAN 总线不同 CPU 上时，消息乱序极易酿成竞态漏洞；用模型检验提前穷举所有消息交错顺序，能在写第一行固件前就消灭致命边界 Bug。',
    },
    studyNotes: {
      softwareAnalogy:
        '如果单元测试是在地图上随机走 10 条路，模型检验（如 TLA+ / NuSMV / SPIN）就是对整张有限状态图做 BFS 穷举，找到通往 Crash 节点的最短路径。',
      osuReference: 'Lee & Seshia Ch.14 (Temporal Logic: LTL) & Ch.15 (Reachability & Model Checking)',
      pitfallWarning:
        '只写安全性不变量 `G !(moving && doorOpen)` 还不够！一个永远停机不动、门永远锁死的系统也满足安全性——所以必须同时验证活性（Liveness）。',
    },
    hasScope: true,
    cameraPosition: [4.2, 3.6, 5.8],
    cameraTarget: [0, 0.15, 0],
  },
  {
    id: 'eecs149-capstone',
    index: 12,
    courseTag: 'Capstone',
    title: 'CPS 与分布式嵌入式通关自测 & 课程进阶地图',
    subtitle: '检验是否真正吃透 UCB EECS 149 与 CMU 18-649：6 道涵盖状态机、调度、CAN 总线与形式化验证的实战题',
    keyTakeaways: [
      '答错任意题目可一键跳回对应 3D 交互实验页亲手验证。',
      '通关后即可在路线图中回看 OSU ENGR 201–203 或迈向下一阶段的 ROS 2 与多机器人调度课程。',
    ],
    engineeringLink: {
      badge: '通关标准',
      title: '目标得分 ≥ 5 / 6：建立硬实时与分布式容错的工程架构能力',
      summary:
        '当你能够把层次状态机、实时可调度性、CAN 逐位仲裁、任务位图看门狗与 LTL 安全不变量融会贯通时，你已经具备设计高可靠嵌入式与具身智能控制系统的核心功底。',
    },
    studyNotes: {
      softwareAnalogy:
        '这 6 道题覆盖了从单核 RTOS 并发到多节点总线与云端弱网的完整可靠性链条，是检验信息物理系统架构直觉的最佳试金石。',
      osuReference: 'Synthesis of UCB EECS 149 + CMU 18-649 → Next: OSU ECE 473, Stanford AA 274A, CMU 16-891',
      pitfallWarning:
        '强烈建议把本课的状态迁移表、看门狗位图和 CAN ID 字典直接应用到你的 STM32/ESP32 实验板上跑一次故障注入测试。',
    },
    cameraPosition: [8.8, 5.0, 10.0],
    cameraTarget: [0.2, 0.35, 0],
  },
];

export const EECS149_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'cps-q1-hsm',
    relatedSlideIndex: 1,
    courseTag: 'EECS 149',
    scenario: '电梯门控系统有 6 个常规业务子状态（关门、开门、驻留、防夹重开等），现在新增“消防紧急迫降”需求：无论当前处于哪个常规态都必须立刻强制开门并禁止运行。',
    question: '在层次状态机（HSM）中最优雅、最不易漏掉边界条件的设计方式是？',
    options: [
      '在 6 个子状态里各复制粘贴一套 if (fire) 判断逻辑',
      '把 6 个常规子状态打包进“Normal Superstate”超状态，只需从超状态边界引出一条抢占弧指向 EMERGENCY_HOLD',
      '用全局变量轮询标志位，等当前关门动作完整跑完再检查',
      '让云端定时下发 10 次开门指令覆盖本地状态',
    ],
    correctIndex: 1,
    explanation: '层次状态机（HSM）的核心威力就是超状态（Superstate）行为继承：一条从超状态边界出发的紧急抢占迁移自动覆盖所有内部子状态，既消除状态弧爆炸，又杜绝新增子状态时漏写急停分支。',
  },
  {
    id: 'cps-q2-hybrid',
    relatedSlideIndex: 2,
    courseTag: 'EECS 149',
    scenario: '一台自主移动机器人以 v₀ = 2.0 m/s 巡航，最大制动减速度为 2.0 m/s²，前方 1.8m 处突然出现障碍物。已知感知 + 通信总延迟 τ_delay = 500ms。',
    question: '按混成制动模型 d_stop = v₀·τ_delay + v₀²/(2a)，机器人能否在碰撞前停下？',
    options: [
      '能停下，制动距离仅 1.0m，还剩 0.8m 裕量',
      '不能停下！500ms 延迟空跑 1.0m + 减速段 1.0m = 2.0m > 1.8m，必然发生碰撞',
      '延迟只影响舒适度，不影响总制动距离',
      '只要把代码循环频率改快，物理减速段距离就会变成 0',
    ],
    correctIndex: 1,
    explanation: '反应延迟阶段机器人仍以原速匀速前冲 d_delay = 2.0 × 0.5 = 1.0m，随后减速段 d_brake = 4 / (2×2) = 1.0m，总停车距离 2.0m 超过 1.8m 初始间距，因此会撞上障碍物！',
  },
  {
    id: 'cps-q3-rms',
    relatedSlideIndex: 4,
    courseTag: 'RTOS / Sched',
    scenario: '单核 MCU 上有 3 个独立周期任务：T1(C=2ms, T=6ms)、T2(C=3ms, T=8ms)、T3(C=3ms, T=12ms)，总 CPU 利用率 U = 95.8% < 100%。',
    question: '对比 RMS（固定速率单调）与 EDF（动态最早截止期优先），哪种判断是正确的？',
    options: [
      '只要 U < 100%，RMS 与 EDF 都一定能保证零截止期错失',
      'RMS 因 U 超过 78% 充分界且在 t=12ms 发生抢占挤压会错失 T3 截止期；而 EDF 理论上限达 100%，可实现零错失调度',
      'RMS 的理论利用率上限高于 EDF',
      '应该把周期最长的 T3 设为最高优先级才能满足 RMS',
    ],
    correctIndex: 1,
    explanation: '按 Liu & Layland 定理，单核上独立周期任务集只要 U ≤ 100%，EDF 必然可调度；而 RMS 的固定优先级在 U = 95.8% 时无法避免 T3 在 t=12ms 被 T1/T2 挤压导致错过截止期。',
  },
  {
    id: 'cps-q4-inversion',
    relatedSlideIndex: 5,
    courseTag: 'RTOS / Sched',
    scenario: '高优先级运动控制任务 T_H 与低优先级传感任务 T_L 共用同一把总线互斥锁，期间中优先级日志任务 T_M 频繁抢占 T_L 导致 T_H 超时报警。',
    question: '为什么开启互斥锁的优先级继承（Priority Inheritance）能解决该问题？',
    options: [
      '它直接杀死了中优先级任务 T_M',
      '它让 T_H 绕过互斥锁直接强行读写总线',
      '当 T_H 等待锁时，内核临时将持锁的 T_L 优先级提升至 T_H 级别，防止 T_M 插队，使 T_L 迅速释锁',
      '它把所有任务都改成同等优先级轮转',
    ],
    correctIndex: 2,
    explanation: '优先级继承协议（PIP）把持锁低优任务 T_L 的有效优先级临时抬高到阻塞其上的高优任务 T_H 的等级，阻断无关中优任务 T_M 抢占，从而将阻塞时间严格限制在单个临界区内。',
  },
  {
    id: 'cps-q5-can',
    relatedSlideIndex: 6,
    courseTag: 'CMU 18-649',
    scenario: '同一条 500kbps CAN 总线上，急停节点（ID = 0x080）、电机驱动节点（ID = 0x1A4）与环境节点（ID = 0x3F0）在同一微秒同时开始发送数据帧。',
    question: 'CAN 总线仲裁阶段会发生什么？',
    options: [
      '三帧发生电气冲突全部损坏，三节点随机退避后重传',
      'ID 最大的 0x3F0 优先级最高，抢先占领总线',
      '物理层“显性 0 覆盖隐性 1”，ID 最小的 0x080 零损耗无碰撞赢得仲裁，另两节点自动退让并转为接收',
      '必须由上位机轮询发令牌，节点不能同时发送',
    ],
    correctIndex: 2,
    explanation: 'CAN 总线采用非破坏性逐位仲裁（线与逻辑：0 显性胜过 1 隐性）。比较最高有效位时，0x080 最先拉出 0，其余发送 1 的节点检测到电平不符立即静默退让，0x080 完整无损发送。',
  },
  {
    id: 'cps-q6-watchdog',
    relatedSlideIndex: 8,
    courseTag: 'CMU 18-649',
    scenario: '某嵌入式节点为了“防止误复位”，在 50ms 硬件定时器中断服务函数里直接调用了 `IWDG_ReloadCounter()` 喂狗。上线后某天通信任务死锁彻底失联，设备却整整一周都没有自动重启。',
    question: '根本原因与正确的看门狗架构改进方案是？',
    options: [
      '把看门狗超时时间从 500ms 改大到 30 秒即可',
      '中断喂狗掩盖了主线程死锁；应改为多任务心跳位图（IO/FSM/Comm 全部置位 0b111 才喂狗），任一任务卡死即触发硬件复位',
      '彻底关闭硬件看门狗，改为软件 try/catch',
      '在通信任务死锁前提前在中断里关掉全局中断',
    ],
    correctIndex: 1,
    explanation: '只要硬件定时器中断还在运行，ISR 喂狗就会不断续命，导致应用层死锁形成“僵尸节点”。改为任务心跳位图与门校验后，任何关键任务失活都会停止喂狗并由硬件可靠拉起复位。',
  },
];

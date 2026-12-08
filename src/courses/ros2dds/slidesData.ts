import type { QuizQuestion, SlideDefinition } from '../../types/course';

export const ROS2_SLIDES: SlideDefinition[] = [
  {
    id: 'ros2-overview',
    index: 1,
    courseTag: 'Overview',
    title: '从 ROS 1 到 ROS 2：去中心化与五层中间件解耦',
    subtitle: '为什么彻底废弃 roscore Master 单点，引入 rcl C 内核 + rmw 插件层与 OMG DDS / Zenoh？',
    keyTakeaways: [
      'ROS 1 的核心软肋：roscore 单点故障、弱网 TCPROS 阻塞、无 QoS 语义、缺乏安全加密与实时支持。',
      'ROS 2 五层抽象栈：应用/语言绑定（rclcpp/rclpy）→ 统一 C 客户端库（rcl）→ 接口类型支持（rosidl）→ 中间件抽象（rmw）→ DDS / Zenoh 传输实现。',
      '点击左侧 3D 协议塔各层或下方分段按钮，逐层透视每层 ABI 边界与核心源码职责！',
    ],
    engineeringLink: {
      badge: '源码级架构',
      title: 'C 语言 rcl 层的存在意义：多语言行为绝对一致',
      summary:
        'ROS 1 的 roscpp 与 rospy 各自重造了一遍协议栈导致行为分叉；ROS 2 把节点、参数、时间与等待集全部下沉到纯 C 的 rcl，C++/Python/Rust 仅做薄封装。',
    },
    studyNotes: {
      softwareAnalogy:
        'rmw 抽象层就像数据库世界的 JDBC / ODBC 驱动规范：上层业务代码只面向统一接口编程，运行期通过环境变量 RMW_IMPLEMENTATION 无缝热切换 CycloneDDS、Fast DDS 或 Zenoh。',
      osuReference: 'ROS 2 Design Articles: Why ROS 2? · Internal ROS 2 Interfaces (rclcpp / rcl / rmw)',
      pitfallWarning:
        '五层抽象带来极强可移植性，但也引入了跨层函数指针跳转、类型擦除与锁边界——这正是后面第 9–11 页实时性难题的架构源头。',
    },
    sourceSnippet: {
      repoPath: 'ros2/rmw/rmw/include/rmw/rmw.h',
      language: 'C',
      code: `// RMW 统一中间件 C ABI：屏蔽底层 DDS / Zenoh 差异
RMW_PUBLIC rmw_ret_t rmw_publish(
  const rmw_publisher_t * publisher,
  const void * ros_message,        // 类型擦除后的消息指针
  rmw_publisher_allocation_t * allocation);

RMW_PUBLIC rmw_ret_t rmw_wait(
  rmw_subscriptions_t * subscriptions,
  rmw_guard_conditions_t * guard_conditions,
  rmw_services_t * services,
  rmw_clients_t * clients,
  rmw_events_t * events,
  rmw_wait_set_t * wait_set,
  const rmw_time_t * wait_timeout);`,
      highlights: [
        '纯 C ABI 接口确保二进制兼容性，并允许 rmw_implementation 动态 dlopen 加载不同厂商插件。',
        'ros_message 以 const void * 擦除 C++ 模板类型，序列化完全委托给 rosidl_message_type_support_t。',
        'rmw_wait 是整个 ROS 2 经典执行器陷入阻塞唤醒的核心系统边界。',
      ],
    },
    cameraPosition: [5.4, 3.6, 6.2],
    cameraTarget: [0, 0.35, 0],
  },
  {
    id: 'publish-callstack',
    index: 2,
    courseTag: 'ROS 2 Arch',
    title: 'publish() 到 take() 全链路源码与 rosidl 类型擦除',
    subtitle: '一条 C++ 强类型消息如何穿越模板层、C 层、CDR 序列化器最终变成网卡上的 UDP/SHM 字节流',
    keyTakeaways: [
      '编译期代码生成（rosidl）：.msg 文件被同时生成 C++ 结构体与 TypeSupport 反射元数据表（字段偏移、类型枚举、序列化函数指针）。',
      '发送路径：rclcpp::Publisher::publish() → 判断进程内/外 → rcl_publish() → rmw_cyclonedds_cpp::rmw_publish() → 包装为 ddsi_serdata → dds_writecdr()。',
      'CycloneDDS 的惰性序列化优化：先封装 serdata_rmw 对象，仅当真正跨网卡发包时才序列化为 OMG CDR 字节流，同进程/本地读端可免反序列化！',
    ],
    engineeringLink: {
      badge: '源码调用栈',
      title: '切换「源码解析」标签查看真实 do_inter_process_publish 到 ddsi_serdata 路径',
      summary:
        '理解 TypeSupport 反射表后就能秒懂为什么改完 .msg 必须重新 colcon build 所有下游包——因为结构体布局与类型哈希（RIHS01）直接决定反序列化内存安全。',
    },
    studyNotes: {
      softwareAnalogy:
        'rosidl TypeSupport 相当于自带运行时反射表（类似 Protobuf Descriptor + vtable）：让纯 C 编写的 rcl 与 rmw 在不知道具体消息类型的情况下完成精确字节编解码。',
      osuReference: 'ros2/rclcpp (publisher.hpp) · ros2/rcl (publisher.c) · ros2/rmw_cyclonedds (serdata.cpp)',
      pitfallWarning:
        '大消息（如 1080p 图像或密集点云）每次经过默认 rmw_publish 的 CDR 序列化都会产生毫秒级 CPU 占用与堆内存拷贝，高帧率场景必须改用进程内通信或共享内存。',
    },
    sourceSnippet: {
      repoPath: 'ros2/rclcpp/.../publisher.hpp -> rmw_cyclonedds/src/rmw_node.cpp',
      language: 'C++',
      code: `// 1. rclcpp: 强类型入口（可选择走 IntraProcess 或 InterProcess）
void Publisher<MessageT>::do_inter_process_publish(const ROSMessageType & msg) {
  auto status = rcl_publish(publisher_handle_.get(), &msg, nullptr);
  if (RCL_RET_OK != status) { rclcpp::exceptions::throw_from_rcl_error(status); }
}

// 2. rmw_cyclonedds_cpp: 封装惰性序列化对象 serdata 并写入 DDS Writer
rmw_ret_t rmw_publish(const rmw_publisher_t * pub, const void * ros_msg, ...) {
  auto info = static_cast<CddsPublisher *>(pub->data);
  struct ddsi_serdata * d = serdata_rmw_from_sample(
      info->sertype, SDK_DATA, ros_msg);  // 通过 rosidl TypeSupport 绑定编码器
  return (dds_writecdr(info->enth.entity, d) >= 0) ? RMW_RET_OK : RMW_RET_ERROR;
}`,
      highlights: [
        'rcl_publish 内部零拷贝直接透传 const void * 指针给注册的 RMW 实现，不做任何额外拷贝。',
        'serdata_rmw_from_sample 利用 rosidl_typesupport_introspection_cpp 反射表将字段按小端序写入 CDR 缓冲区。',
        'CycloneDDS 通过 dds_writecdr 把序列号与序列化样本直接插入 WriterHistoryCache (WHC)。',
      ],
    },
    hasScope: true,
    cameraPosition: [0.2, 3.1, 6.6],
    cameraTarget: [0, 0.1, 0],
  },
  {
    id: 'executor-starvation',
    index: 3,
    courseTag: 'ROS 2 Arch',
    title: 'Executor 调度器源码：WaitSet 轮询饥饿 vs EventsExecutor',
    subtitle: '深入 single_threaded_executor.cpp：为何高频 Timer 能 100% 饿死 Subscription 回调？',
    keyTakeaways: [
      '经典 SingleThreadedExecutor 每次循环都重建 rcl_wait_set_t 并调用 rcl_wait()，扫描所有实体（O(M) 实体数开销）。',
      '源码硬伤：get_next_executable() 严格按 Timer → Subscription → Service → Client 固定顺序挑选就绪实体——只要 Timer 周期 ≤ 单次回调耗时，Timer 永远就绪，订阅回调彻底被饿死！',
      '新一代 EventsExecutor（源自 iRobot 贡献并合入主线）：实体就绪时主动向无锁 EventsQueue 推事件，执行器按 FIFO 公平弹出，既根除轮询开销又消除饥饿！',
    ],
    engineeringLink: {
      badge: '经典源码坑',
      title: '切换下方 WaitSet Polling ↔ EventsExecutor 亲眼看甘特图饥饿瞬间消失',
      summary:
        '实车控制节点常把 500Hz 控制 Timer 和传感器 Subscription 放进同一个 SingleThreadedExecutor；一旦控制计算偶发超时超过周期，传感器回调会立刻被完全饿死！',
    },
    studyNotes: {
      softwareAnalogy:
        'rcl_wait_set_t 好比 Linux 远古的 select()（每次都要把全部 fd 重新拷贝进集合再线性扫描）；EventsExecutor 则是 epoll 事件驱动回调模型：不用就不付代价。',
      osuReference: 'ros2/rclcpp: single_threaded_executor.cpp · experimental/executors/events_executor.cpp',
      pitfallWarning:
        '即便是 StaticSingleThreadedExecutor 也只是缓存了实体列表、减少了 waitset 重建，但依旧保留了“先查 Timer 后查 Subscription”的饥饿调度顺序；彻底公平需用 EventsExecutor 或独立线程隔离。',
    },
    sourceSnippet: {
      repoPath: 'ros2/rclcpp/src/rclcpp/executors/single_threaded_executor.cpp',
      language: 'C++',
      code: `// 经典 Executor::get_next_ready_executable() 固定轮询顺序（饥饿根源！）
bool Executor::get_next_ready_executable(AnyExecutable & any_exec) {
  // 1. 永远先检查 Timer！高频超时 Timer 会无限拦截下方分支
  if (get_next_timer(any_exec))        { return true; }
  // 2. 只有全部 Timer 都未就绪时，Subscription 才有机会被调度
  if (get_next_subscription(any_exec)) { return true; }
  if (get_next_service(any_exec))      { return true; }
  if (get_next_client(any_exec))       { return true; }
  return false;
}

// 对比 EventsExecutor: 实体就绪回调直接 push 到 FIFO EventsQueue
void EventsExecutor::spin() {
  while (rclcpp::ok()) {
    if (events_queue_->dequeue(event, timeout)) { execute_event(event); }
  }
}`,
      highlights: [
        '第 3 行硬编码优先级导致当 Timer 周期 ≤ 回调执行耗时 时，get_next_subscription 永远得不到执行。',
        '每次 wait_for_work() 都需清零并重新填充 rcl_wait_set_t，节点实体超过几十个后 CPU 消耗显著上升。',
        'EventsExecutor 通过底层 RMW 回调通知机制将事件压入队列，实现 O(1) 唤醒与 FIFO 公平执行。',
      ],
    },
    hasScope: true,
    cameraPosition: [0, 3.4, 6.7],
    cameraTarget: [0, 0.2, 0],
  },
  {
    id: 'callback-intraprocess',
    index: 4,
    courseTag: 'ROS 2 Arch',
    title: 'CallbackGroup 并发锁与进程内零拷贝池源码',
    subtitle: 'MultiThreadedExecutor 如何靠原子布尔防止回调重入？IntraProcessManager 又怎样绕过 DDS 实现零拷贝？',
    keyTakeaways: [
      '回调组（CallbackGroup）是 ROS 2 的并发粒度单位：MutuallyExclusive 内部维护原子标志 can_be_taken_from，同一时刻只允许线程池里 1 个线程进入该组回调，防数据竞争。',
      'Reentrant 回调组允许多个线程并发执行同一回调（例如在 Service 回调内同步等待另一 Service，否则在互斥组里会瞬间自死锁！）。',
      '进程内零拷贝（use_intra_process_comms(true)）：发布 std::unique_ptr<Msg> 时，IntraProcessManager 直接把智能指针存进环形缓冲槽转移给同进程订阅者，全程跳过 CDR 序列化与 DDS 协议栈！',
    ],
    engineeringLink: {
      badge: '生产死锁排查',
      title: '在 MutuallyExclusive 组里同步调用 Service 为什么会 100% 死锁？',
      summary:
        '线程 1 持有互斥回调组锁并在回调内阻塞等待 Service 响应；响应回调恰好也在同一个互斥组里等待线程 1 释放锁——将客户端放进独立回调组或改用 Reentrant 即可解开死锁。',
    },
    studyNotes: {
      softwareAnalogy:
        'MutuallyExclusive 回调组等价于 Go/Erlang 的单线程 Actor 邮箱（天然串行免加锁）；IntraProcessManager 则是同进程内的 std::move(unique_ptr) 所有权交接棒。',
      osuReference: 'ros2/rclcpp: callback_group.hpp · experimental/intra_process_manager.hpp',
      pitfallWarning:
        '进程内零拷贝必须发布 std::unique_ptr<Msg>！如果你调用 pub->publish(const Msg &) 传常引用，哪怕开了 use_intra_process_comms(true)，rclcpp 也会被迫先拷贝一份堆对象！',
    },
    sourceSnippet: {
      repoPath: 'ros2/rclcpp/.../callback_group.hpp & intra_process_manager.hpp',
      language: 'C++',
      code: `// 1. MultiThreadedExecutor 抢占前通过原子 exchange 锁定 MutuallyExclusive 组
bool CallbackGroup::can_be_taken_from() const {
  return can_be_taken_from_.load(); // MutuallyExclusive 组在执行期间置为 false
}

// 2. 进程内零拷贝：发布 unique_ptr 时直接转移指针所有权，完全绕过 rmw_publish!
template<typename MessageT>
void Publisher<MessageT>::publish(std::unique_ptr<MessageT> msg) {
  if (options_.use_intra_process_comm) {
    // 若仅有 1 个同进程订阅者，直接零拷贝 move(msg) 进订阅缓冲队列
    intra_process_manager_->do_intra_process_publish(id, std::move(msg));
  }
}`,
      highlights: [
        'MultiThreadedExecutor 的工作线程用 atomic::exchange(false) 竞争回调组，执行完毕在 finally 作用域恢复 true。',
        '若同进程有多个订阅者，IntraProcessManager 会将 unique_ptr 提升为只读 shared_ptr<const Msg> 共享零拷贝。',
        '注意：开启进程内零拷贝的同时，若存在跨进程订阅者，仍会额外触发一次 do_inter_process_publish。',
      ],
    },
    cameraPosition: [0, 3.3, 6.6],
    cameraTarget: [0, 0.2, 0],
  },
  {
    id: 'dcps-dataspace',
    index: 5,
    courseTag: 'DDS Core',
    title: 'DDS 设计哲学：DCPS 全局数据空间 vs 消息队列',
    subtitle: '忘记“发邮件给谁”，DDS 把整个分布式系统抽象成一张按 Key 索引、实时同步的全局共享内存表',
    keyTakeaways: [
      '传统中间件（MQTT / ZeroMQ / ROS 1）以“消息通道”为中心，需要显式关注 Broker、路由与上下线时序；OMG DDS 采用 DCPS（Data-Centric Publish-Subscribe）以数据为中心哲学。',
      '全局数据空间（Global Data Space）：Topic 是带强类型 Schema 和主键（@key）的分布式关系表；每个机器人/传感器对应表中的一条 Instance（状态机：ALIVE / NOT_ALIVE_DISPOSED / NOT_ALIVE_NO_WRITERS）。',
      '时空彻底解耦：任何新节点随时接入，凭借 Transient Local 持久化策略即可自动同步最新状态快照（Late-Joiner），无需业务层手写“请求全量同步 RPC”。',
    ],
    engineeringLink: {
      badge: '架构权衡',
      title: '为什么 ROS 2 地图 /map 与静态坐标 /tf_static 天然依赖 DCPS 思想？',
      summary:
        '建图节点只在启动时发布一次 /map，10 分钟后新拉起的导航或可视化节点仍能立刻收到完整地图——这正是 DDS 全局数据空间 + TRANSIENT_LOCAL 持久化的核心价值。',
    },
    studyNotes: {
      softwareAnalogy:
        '如果说 RabbitMQ/Kafka 是按时间追加的日志流，那 DDS 的 DCPS 就像一张“内置发布订阅与 TTL 的分布式实时 Redis Hash 表”：你关心的永远是每个 Key 当前的真实物理状态。',
      osuReference: 'OMG DDS Specification v1.4 (Section 2.2 DCPS Model) · CycloneDDS Entity Architecture',
      pitfallWarning:
        'ROS 2 目前仅暴露了 DDS DCPS 能力的一小部分（例如大多数标准 .msg 未启用 @key 多实例主键过滤与内容过滤 ContentFilteredTopic），因此很多高阶数据空间特性需要直接调原生 DDS 或扩展封装。',
    },
    sourceSnippet: {
      repoPath: 'eclipse-cyclonedds/src/core/ddsc/include/dds/dds.h',
      language: 'C',
      code: `// OMG DDS DCPS 实体层次：DomainParticipant -> Topic -> Writer/Reader
dds_entity_t participant = dds_create_participant(DDS_DOMAIN_DEFAULT, NULL, NULL);
dds_entity_t topic = dds_create_topic(participant, &RobotPose_desc, "robot_pose", NULL, NULL);

// 数据以 Keyed Instance 形式驻留在全局数据空间，带完整生命周期元信息
dds_sample_info_t info;
dds_take(reader, samples, &info, 1, 1);
if (info.instance_state == DDS_IST_ALIVE) {
  update_robot_state(samples[0]);      // 活跃实例状态更新
} else if (info.instance_state == DDS_IST_NOT_ALIVE_NO_WRITERS) {
  mark_robot_offline(info.instance_handle); // 写端失联自动感知
}`,
      highlights: [
        '每个 dds_sample_info_t 都携带 instance_state、valid_data 与 source_timestamp，天然承载设备在线状态机。',
        '写端崩溃或租约到期时，DDS 内核自动向读端推送 NOT_ALIVE_NO_WRITERS 状态变更，无需业务层额外造心跳轮询。',
        '所有实体通过统一整型句柄 dds_entity_t 管理，底层使用引用计数与无锁哈希表索引。',
      ],
    },
    cameraPosition: [0, 3.4, 6.7],
    cameraTarget: [0, 0.2, 0],
  },
  {
    id: 'rtps-discovery',
    index: 6,
    courseTag: 'DDS Core',
    title: 'RTPS 线协议与 SPDP / SEDP 两阶段自动发现源码',
    subtitle: '去掉 Master 中心节点并非免费午餐：全网去中心化握手如何把发现开销推向 O(N²·E)？',
    keyTakeaways: [
      'RTPS（Real-Time Publish-Subscribe）是 OMG 标准线协议，保证 CycloneDDS、Fast DDS、RTI Connext 等不同厂商能在同一网段原生互通。',
      '两阶段发现机制：① SPDP 通过 UDP 组播（239.255.0.1）周期广播 DomainParticipant GUID 与单播地址；② 彼此认出后，双方通过内置可靠主题 SEDP 互相交换所有 Publisher/Subscriber 的 Topic、类型与 QoS。',
      '拖动下方节点数 N 与每节点端点数 E，观察 3D 全连接网格变密，下方曲线直观展示 O(N²) 组播洪泛如何瞬间拉爆无线信道！',
    ],
    engineeringLink: {
      badge: '多机部署痛点',
      title: '20 台机器人 × 每台 15 个节点 = 启动瞬间数万条 SEDP 握手报文',
      summary:
        '在有线千兆局域网下 N=20 尚可承受，但一旦部署在普通 Wi-Fi 共享同一 ROS_DOMAIN_ID，启动风暴会让 AP 丢包导致节点互相“假失联”反复重连。',
    },
    studyNotes: {
      softwareAnalogy:
        'SPDP 类似局域网里的 ARP / mDNS 广而告之（“我上线了，IP 是 X”），SEDP 则是随后每个新节点都要和全网所有老节点逐一互换完整 API Swagger 文档（全连接图 N(N-1) 边）。',
      osuReference: 'OMG RTPS v2.5 Specification (Ch. 8.5 Discovery) · CycloneDDS ddsi_discovery.c',
      pitfallWarning:
        '调试单机多终端时务必设置 ROS_LOCALHOST_ONLY=1（Jazzy 起改为 ROS_AUTOMATIC_DISCOVERY_RANGE=LOCALHOST），否则你笔记本上跑的仿真节点会把办公室所有同事的真机一起发现并互相注入话题！',
    },
    sourceSnippet: {
      repoPath: 'eclipse-cyclonedds/src/core/ddsi/src/ddsi_discovery.c',
      language: 'C',
      code: `// 阶段 1: SPDP 周期向 239.255.0.1 组播宣告 Participant GUID 与租约
int spdp_write(struct ddsi_participant * pp) {
  ddsi_plist_t ps;
  ddsi_plist_add_locator(&ps, PID_UNICAST_LOCATOR, &pp->gv->loc_default_uc);
  // 写入内置 Best-Effort 主题 DCPSParticipant
  return write_builtin_topic(pp, DDSI_ENTITYID_SPDP_BUILTIN_PARTICIPANT_WRITER, &ps);
}

// 阶段 2: SEDP 用内置 Reliable + TransientLocal 主题向所有远端同步端点元数据
int sedp_write_writer(struct ddsi_writer * wr) {
  // N 个节点各向 (N-1) 个远端可靠推送全部 Writer/Reader QoS -> O(N^2 * E)
  return write_builtin_topic(wr->c.pp, DDSI_ENTITYID_SEDP_BUILTIN_PUBLICATIONS_WRITER, &wr->xqos);
}`,
      highlights: [
        'SPDP 使用 Best-Effort 组播周期广播；一旦收到新远端 GUID，内核立刻触发本地内置 SEDP Writer 向对方推送全部端点清单。',
        'SEDP 本身构建在 RELIABLE + TRANSIENT_LOCAL 内置主题之上，丢包时会触发重传，在弱网下进一步放大拥塞。',
        'CycloneDDS 通过 ddsi_guid_t 哈希表快速去重，但物理链路的 O(N²) 组播扇出仍由协议语义本身决定。',
      ],
    },
    hasScope: true,
    cameraPosition: [0, 3.6, 7.0],
    cameraTarget: [0, 0.1, 0],
  },
  {
    id: 'whc-reliable',
    index: 7,
    courseTag: 'DDS Core',
    title: 'WriterHistoryCache 与 HEARTBEAT / ACKNACK 重传源码',
    subtitle: '深入 CycloneDDS ddsi_whc.c：基于 UDP 如何实现比 TCP 更灵活的“部分可靠”与滑动窗口？',
    keyTakeaways: [
      'TCP 是无差别字节流可靠，丢 1 个旧包也会把后面全部新传感器帧死死卡住（队头阻塞）；RTPS 在 UDP 上自建了按样本序列号管理的 WriterHistoryCache (WHC)。',
      'CycloneDDS 的 WHC 维护双重索引：按 Sequence Number 组织的重传索引（响应 ACKNACK 精准补发缺失包）与按 Key 组织的实例索引（支持 KEEP_LAST(k) 自动淘汰旧帧）。',
      '在下方控制台中注入 Seq #3 丢包，对比 RELIABLE 精准补发、KEEP_LAST(depth=2) 过早淘汰引发 GAP，以及 KEEP_ALL 缓存满载触发写端反压阻塞！',
    ],
    engineeringLink: {
      badge: '源码级排障',
      title: '为什么 KEEP_ALL + RELIABLE 配慢速订阅者会让发布者 publish() 卡死？',
      summary:
        '当一个慢速日志订阅者迟迟不回 ACKNACK 确认，写端 WHC 里的样本永远不能释放；在 KEEP_ALL 策略下写端会触发反压直接阻塞调用线程，拖垮整个实时发布节点！',
    },
    studyNotes: {
      softwareAnalogy:
        'WriterHistoryCache 相当于一个带版本号（SeqNum）与过期策略的发送环形缓存：HEARTBEAT 是写端定期广播的“我已发到第 5 号”，ACKNACK 是读端回传的“位图显示我缺第 3 号，请只补发第 3 号”。',
      osuReference: 'OMG RTPS v2.5 Ch. 8.4 (Stateful Writer/Reader) · CycloneDDS ddsi_whc.c & ddsi_transmit.c',
      pitfallWarning:
        '高帧率传感器话题（LiDAR、相机、IMU）务必用 BEST_EFFORT + KEEP_LAST(1~5)；强行开 RELIABLE 在丢包时会触发历史帧重传，把宝贵的无线带宽全浪费在早已过期的 50ms 前旧位姿上！',
    },
    sourceSnippet: {
      repoPath: 'eclipse-cyclonedds/src/core/ddsi/src/ddsi_whc.c',
      language: 'C',
      code: `// CycloneDDS WriterHistoryCache 双索引核心结构（简化）
struct whc_node {
  ddsi_seqno_t seq;               // 单调递增序列号（用于 HEARTBEAT/ACKNACK 重传）
  struct ddsi_serdata * plist;    // 指向惰性序列化样本（零重复拷贝）
  struct whc_node * next_seq;     // 按序列号升序链表/树索引
  struct whc_idxnode * idxnode;   // 按 Keyed Instance 组织的淘汰索引
};

// 收到读端 ACKNACK 位图后，仅重传缺失的序列号样本
void handle_acknack(struct ddsi_writer * wr, struct ddsi_proxy_reader * prd,
                    ddsi_seqno_t base_seq, uint32_t bitmap) {
  for (int i = 0; i < 32; i++) {
    if (bitmap & (1u << (31 - i))) { retransmit_from_whc(wr, prd, base_seq + i); }
  }
}`,
      highlights: [
        'WHC 保存的是 ddsi_serdata 引用计数指针，多订阅者重传共享同一份序列化字节缓冲区，避免重复编码。',
        'ReaderProxy 记录每个远端读端已确认的最大连续序列号 ack_seq，所有读端均确认后样本才从 WHC 回收。',
        '若 KEEP_LAST(depth) 过小导致未确认样本被新样本覆盖，写端只能发 GAP 子消息通知读端永久跳过该帧。',
      ],
    },
    hasScope: true,
    cameraPosition: [0, 3.2, 6.7],
    cameraTarget: [0, 0.15, 0],
  },
  {
    id: 'qos-rxo',
    index: 8,
    courseTag: 'DDS Core',
    title: 'QoS 正交契约与 RxO（Requested vs Offered）匹配源码',
    subtitle: '为什么 ros2 topic list 能看到话题、节点也没报错，却一条数据都收不到？—— 90% 是 RxO 不兼容',
    keyTakeaways: [
      'DDS 把通信行为拆解为 22 项正交 QoS 策略（ROS 2 暴露核心 6 项：Reliability、Durability、History、Deadline、Lifespan、Liveliness）。',
      'RxO（Requested vs Offered）非对称偏序原则：写端承诺的保障等级必须 ≥ 读端要求的等级（例如 Reliable 写端可以喂 BestEffort 读端，但 BestEffort 写端绝不能匹配 Reliable 读端！）。',
      '在下方自由组合 Writer 与 Reader 的 4 项 QoS 参数，直观看 3D 契约门禁如何放行或竖起红色 QOS_INCOMPATIBLE 隔离盾！',
    ],
    engineeringLink: {
      badge: '经典调试排障',
      title: '用 ros2 topic info -v /scan 一秒揪出静默失联的 QoS 错配',
      summary:
        '传感器驱动常用 SensorDataQoS（BEST_EFFORT），而用户新建订阅默认是 RELIABLE；按 RxO 规则 SEDP 阶段直接静默拒绝匹配，终端默认不崩溃也不报错，必须查 -v 或注册 incompatible_qos 回调！',
    },
    studyNotes: {
      softwareAnalogy:
        'RxO 就像 TypeScript/面向对象里的接口契约协变（Contract Subtyping）：服务提供方（Writer）只能给出更强或相等的 SLA 承诺，绝不能拿“尽力而为”去糊弄要求“强一致必达”的消费方（Reader）。',
      osuReference: 'OMG DDS v1.4 Section 2.2.3 (RxO Compatibility Table) · ros2/rmw qos_profiles.h',
      pitfallWarning:
        '千万不要把 TRANSIENT_LOCAL（持久化）与 BEST_EFFORT 混搭期待可靠拉取历史——历史缓存重传高度依赖 RELIABLE 握手，否则晚加入节点极易丢掉历史快照。',
    },
    sourceSnippet: {
      repoPath: 'eclipse-cyclonedds/src/core/ddsi/src/ddsi_qosmatch.c',
      language: 'C',
      code: `// SEDP 端点匹配时的 RxO (Offered >= Requested) 核心偏序判定
bool qos_match_mask_p(const dds_qos_t * rd, const dds_qos_t * wr, uint64_t * reason) {
  // 1. Reliability: Offered(wr) 必须 >= Requested(rd)
  if (wr->reliability.kind < rd->reliability.kind) {
    *reason = DDS_RELIABILITY_QOS_POLICY_ID; return false;
  }
  // 2. Durability: VOLATILE(0) < TRANSIENT_LOCAL(1)
  if (wr->durability.kind < rd->durability.kind) {
    *reason = DDS_DURABILITY_QOS_POLICY_ID; return false;
  }
  // 3. Deadline: 写端周期必须 <= 读端允许的最大周期
  if (wr->deadline.deadline > rd->deadline.deadline) {
    *reason = DDS_DEADLINE_QOS_POLICY_ID; return false;
  }
  return true; // 全部满足才建立 ReaderProxy <-> WriterProxy 数据通道
}`,
      highlights: [
        '枚举值在源码中按保障强度递增排序（BEST_EFFORT=0 < RELIABLE=1，VOLATILE=0 < TRANSIENT_LOCAL=1），使判定退化为简单整数比较。',
        '匹配失败时底层触发 DDS_OFFERED/REQUESTED_INCOMPATIBLE_QOS_STATUS 事件，但不会抛出异常。',
        '只有通过 qos_match_mask_p 的端点对才会分配 proxy_reader 路由表项并真正开始发送用户数据。',
      ],
    },
    cameraPosition: [0, 3.2, 6.6],
    cameraTarget: [0, 0.15, 0],
  },
  {
    id: 'realtime-jitter',
    index: 9,
    courseTag: 'Real-Time',
    title: '未解难题 ①：硬实时链路断裂、堆分配与跨层优先级反转',
    subtitle: '为什么装了 Linux PREEMPT_RT 实时内核，ROS 2 的 1kHz 控制环依然出现毫秒级 p99.9 抖动？',
    keyTakeaways: [
      '硬实时（Hard Real-Time）看的不是平均延迟 p50，而是最坏长尾延迟 p99.9 / max——只要 1000 次循环里有 1 次超过 1000μs，伺服驱动器就会报超时急停！',
      'ROS 2 至今未彻底打通的三道断层：① rosidl 变长消息（std::vector/string）在收发路径隐式触发 malloc 与缺页中断；② DDS 内部 recv 线程默认跑在 SCHED_OTHER，吞掉用户线程 SCHED_FIFO 优先级造成跨层优先级反转；③ 多层锁与共享 Executor 阻塞。',
      '逐个勾选下方 4 项实时加固开关，观察 3D 瓶颈红灯逐一熄灭，底部直方图 p99.9 从 >1500μs 收敛至 <200μs！',
    ],
    engineeringLink: {
      badge: '工业实操真相',
      title: '为什么严肃的工业机器人常把 1kHz 底层控制剥离出 DDS，放在 ros2_control 单进程实环？',
      summary:
        '因为通用 DDS 协议栈无法端到端保证零动态内存分配与内核线程优先级继承；生产级方案通常用 ros2_control + mlockall + CPU 核隔离运行纯硬实时控制，再用无锁 realtime_tools::RealtimeBuffer 与非实时 ROS 2 话题桥接。',
    },
    studyNotes: {
      softwareAnalogy:
        '只装 PREEMPT_RT 却不管 rosidl 动态 malloc 和 DDS 后台线程优先级，就像给跑车装了 F1 发动机却在市区早高峰等红灯——瓶颈全卡在内存分配锁和中间线程排队上。',
      osuReference: 'ROS 2 Real-Time Working Group Design Docs · ros2_control & realtime_tools',
      pitfallWarning:
        '切记不要在 SCHED_FIFO 实时回调里直接调用 RCLCPP_INFO() 打印日志！日志写入磁盘/标准输出会触发不可预测的内核 I/O 阻塞，瞬间拉爆实时截止期。',
    },
    sourceSnippet: {
      repoPath: 'ros2/realtime_tools & rosidl_runtime_cpp (Real-Time Gaps)',
      language: 'C++',
      code: `// 硬实时加固：锁死物理内存防缺页 + 设 SCHED_FIFO，但无法自动穿透 DDS 内部线程！
mlockall(MCL_CURRENT | MCL_FUTURE);                  // 防止运行时 Page Fault
struct sched_param sp{ .sched_priority = 80 };
pthread_setschedparam(pthread_self(), SCHED_FIFO, &sp);

// 痛点根源：rosidl 生成的默认消息仍硬编码 std::vector（默认 std::allocator）
struct PointCloud2_ {
  std::vector<uint8_t, std::allocator<uint8_t>> data; // 反序列化时隐式调用 malloc()!
};
// 生产妥协：用无锁双缓冲把非实时 DDS 回调与 1kHz ros2_control 实时循环彻底解耦
realtime_tools::RealtimeBuffer<Twist> rt_cmd_buf;`,
      highlights: [
        'C++ std::allocator 触发 brk/mmap 或 glibc arena 锁竞争时，单次抖动可轻易飙升至 500–1500μs。',
        '即便应用线程设置了 SCHED_FIFO，DDS 底层 recv 线程若仍为普通时间片调度，系统高负载下数据包根本进不来。',
        '社区虽推动自定义分配器与 EventsExecutor，但跨整个生态（Nav2 / MoveIt / RMW）的端到端硬实时至今仍是未完全解决的开放难题。',
      ],
    },
    hasScope: true,
    cameraPosition: [0, 3.2, 6.8],
    cameraTarget: [0, 0.15, 0],
  },
  {
    id: 'zerocopy-pod-limit',
    index: 10,
    courseTag: 'Real-Time',
    title: '未解难题 ②：变长消息“伪零拷贝”死结与 RMW 碎片化',
    subtitle: '为什么 4MB 点云跨进程发 30Hz 就吃掉 480MB/s 内存带宽？borrow_loaned_message 为何拿 PointCloud2 没办法？',
    keyTakeaways: [
      '传统跨进程 DDS 发布 1 帧数据要经历 4 次内存拷贝（应用结构体 → CDR 序列化缓冲 → 内核 Socket → 读端缓冲 → 反序列化结构体），多路激光雷达与相机轻松吃光边缘计算板内存带宽。',
      'ROS 2 推出的跨进程零拷贝 API borrow_loaned_message()（底层接 Eclipse Iceoryx 共享内存）要求消息必须是定长 POD 结构体（rosidl_generator_traits::is_pod<T> == true），不能包含指针或动态 std::vector！',
      '在下方把传输模式切到「Iceoryx SHM 零拷贝」，再把消息类型切到「变长 PointCloud2 (vector)」，亲眼目睹零拷贝失效并退回 4 次拷贝！',
    ],
    engineeringLink: {
      badge: '前沿演进 · Agnocast',
      title: '为何自动驾驶与具身智能社区催生了 Agnocast 与 Iceoryx2 突围方案？',
      summary:
        '真实视觉与点云消息长度每帧变化，强行按最大尺寸定长分配（Bounded Array）会浪费 10 倍内存；因此 Tier IV 开源了基于内核模块的 Agnocast，绕开标准 RMW 序列化限制以支持变长非 POD 对象的跨进程零拷贝。',
    },
    studyNotes: {
      softwareAnalogy:
        'std::vector 内部只存了 3 个指针，真正的数据躺在发送方进程的私有堆里——直接把结构体放进共享内存，另一个进程解引用那个指针只会立刻触发 SIGSEGV 段错误崩溃！',
      osuReference: 'ROS 2 REP-2007 (Type Adaptation) · rclcpp borrow_loaned_message · Agnocast / Iceoryx2',
      pitfallWarning:
        '选型前务必查清所用 RMW 插件矩阵：rmw_fastrtps、rmw_cyclonedds（配 Iceoryx）与 rmw_zenoh 对共享内存零拷贝的支持程度互不统一，切勿假设写上 borrow_loaned_message() 就自动零拷贝！',
    },
    sourceSnippet: {
      repoPath: 'ros2/rclcpp/include/rclcpp/publisher.hpp (Loaned Message Constraint)',
      language: 'C++',
      code: `// 跨进程零拷贝标准 API：向 RMW/Iceoryx 借用共享内存槽位原地填充
auto loaned_msg = publisher->borrow_loaned_message();
if (publisher->can_loan_messages()) {
  // 仅当消息为定长 Plain Old Data (is_pod / has_bounded_size) 时才走真 SHM!
  loaned_msg.get().x = 1.25;
  publisher->publish(std::move(loaned_msg)); // 仅传递 64-bit 共享内存偏移指针
}
// 变长陷阱: sensor_msgs::msg::PointCloud2 含 std::vector<uint8_t>
// -> rosidl_generator_traits::is_pod<PointCloud2>::value == false
// -> 无法直接放入 Iceoryx SHM，被迫退化回 CDR 序列化拷贝或改用 Agnocast!`,
      highlights: [
        '第 2 行 borrow_loaned_message() 若底层 RMW 不支持或消息非 POD，会静默退化回普通堆分配 + 序列化拷贝！',
        '同进程多节点可通过 ComposableNode 合并进同一 OS 进程走 IntraProcessManager（支持变长），但牺牲了进程故障隔离（一个节点段错误全车崩溃）。',
        '跨进程既要故障隔离、又要变长零拷贝，是目前 ROS 2 RMW 抽象层最著名的架构痛点之一。',
      ],
    },
    hasScope: true,
    cameraPosition: [0, 3.2, 6.7],
    cameraTarget: [0, 0.15, 0],
  },
  {
    id: 'discovery-storm-zenoh',
    index: 11,
    courseTag: 'Real-Time',
    title: '未解难题 ③：Wi-Fi 发现风暴灾难与 rmw_zenoh 架构演进',
    subtitle: '当多台移动机器人驶入同一无线局域网：从 DDS 组播瘫痪到官方 Tier-1 新宠 rmw_zenoh_cpp 的取舍',
    keyTakeaways: [
      'IEEE 802.11 Wi-Fi 为了照顾信号最弱的终端，把所有 UDP 组播帧强制降速到最低基础速率（常为 1–6 Mbps）且无链路层 ACK！DDS 默认的 SPDP/SEDP 组播在无线多机下极易吃满空口时间。',
      '补丁方案（Fast DDS Discovery Server）：引入中心发现服务器消除了组播，但仍保留复杂 XML 配置且跨公网/NAT 穿透困难。',
      '范式跃迁（rmw_zenoh_cpp，ROS 2 Kilted 起升格 Tier-1 支持）：抛弃 DDS 组播，节点通过单播 Session 接入 Zenoh Router，发现报文骤降 95%+ 且天然支持跨 WAN/4G 路由——但代价是引入 Router 运维依赖及本地 SHM 零拷贝生态仍在追赶！',
    ],
    engineeringLink: {
      badge: '多机通信选型',
      title: '单机内网高吞吐 vs 多机无线/云边协同，RMW 到底怎么选？',
      summary:
        '目前没有银弹：车体内部高速闭环（激光雷达/视觉/控制）优先 CycloneDDS / Fast DDS（加本地 SHM 或进程内组合节点）；车队间跨 Wi-Fi / 4G 调度与云端桥接则用 rmw_zenoh 或 Zenoh Bridge 彻底隔离发现域。',
    },
    studyNotes: {
      softwareAnalogy:
        'DDS Multicast 像 50 个人在体育馆里用大喇叭互相喊话找搭档；rmw_zenoh Router 则是建了一套高速电话交换机 + 路由表，大家只在建立连接时登记一次 KeyExpr，通信精准单播直达。',
      osuReference: 'ROS 2 REP-2016 / ros2/rmw_zenoh Design Document · Zenoh vs DDS Wireless Benchmarks',
      pitfallWarning:
        '切忌把车体内部 50 个高频率感知/控制话题直接裸暴露到车队共享 Wi-Fi 上！无论用 DDS 还是 Zenoh，都要做内外网隔离，只向车队网络导出低频状态与调度指令。',
    },
    sourceSnippet: {
      repoPath: 'ros2/rmw_zenoh/rmw_zenoh_cpp/src/detail/liveliness_utils.cpp',
      language: 'C++',
      code: `// rmw_zenoh 将 ROS 2 图拓扑编码为极简 Zenoh KeyExpr 单播注册到 Router
// 格式: <domain_id>/<topic_name>/<type_name>/<type_hash>
std::string ros_topic_name_to_zenoh_key(
    size_t domain_id, const std::string & topic, const std::string & type_hash) {
  return std::to_string(domain_id) + "/" + topic + "/" + type_hash;
}

// 启动节点时仅需与本地/边缘 zenohd Router 建立 1 条单播 Session
// 彻底消灭 DDS 组播 SPDP/SEDP O(N^2) 风暴，无线网络发现开销降幅 > 95%
z_owned_session_t session = z_open(z_move(config));`,
      highlights: [
        '每个节点只需维护与 zenohd Router 的单播会话，节点数 N 增加时发现报文呈严格线性 O(N)。',
        'KeyExpr 支持通配符路由与跨 NAT/TCP 广域网穿透，无需在多机无线环境折腾复杂的 DDS XML Peer 列表。',
        '工程权衡：Router 进程需要纳入系统监控与高可用架构，且与标准 borrow_loaned_message 的零拷贝衔接仍在持续演进中。',
      ],
    },
    hasScope: true,
    cameraPosition: [0, 3.5, 6.9],
    cameraTarget: [0, 0.15, 0],
  },
  {
    id: 'ros2-capstone',
    index: 12,
    courseTag: 'Capstone',
    title: 'ROS 2 & DDS 架构师通关自测 & 具身智能路线图',
    subtitle: '检验是否真正吃透 ROS 2 源码架构、DDS 设计哲学与实时性难题：6 道高频架构与生产排障实战题',
    keyTakeaways: [
      '每道题对应真实源码机制与线上故障案例，答错可一键跳回对应 3D 实验页与源码透视面板复盘。',
      '通关后已打通「底层电路（ENGR 201–203）→ 实时状态机与总线（EECS 149 / 18-649）→ 机器人中间件源码（ROS 2 & DDS）」全栈三部曲！',
    ],
    engineeringLink: {
      badge: '架构师通关',
      title: '目标得分 ≥ 5 / 6：具备独立诊断 ROS 2 中间件与实时性瓶颈的底层能力',
      summary:
        '当你面对话题静默失联、高频回调饥饿、点云吃爆内存带宽或 Wi-Fi 多机掉线时，能直接从 rclcpp / WHC / RxO / is_pod / Zenoh 源码层一针见血定位根因，这门课就彻底通关了。',
    },
    studyNotes: {
      softwareAnalogy:
        '学完框架 API 只能照着 Demo 拼节点；看透 rclcpp → rcl → rmw → DDS/Zenoh 源码与局限性，才能真正掌控复杂具身智能系统的稳定性边界。',
      osuReference: 'Synthesis of ROS 2 Jazzy/Kilted Core · Eclipse CycloneDDS · OMG RTPS · rmw_zenoh',
      pitfallWarning:
        '推荐配合 ros2_tracing（LTTng）与 Wireshark 的 RTPS 协议解析插件在真机上亲自抓取一次 SPDP/SEDP、ACKNACK 与 Executor 回调轨迹，纸上源码立刻变成肌肉记忆。',
    },
    cameraPosition: [8.6, 5.0, 9.8],
    cameraTarget: [0, 0.35, 0],
  },
];

export const ROS2_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'ros2-q1-executor',
    relatedSlideIndex: 2,
    courseTag: 'ROS 2 Arch',
    scenario: '某控制节点在单个 SingleThreadedExecutor 中注册了一个 500Hz（周期 2ms）的控制 Timer（耗时约 2.1ms）和一个 200Hz 的 IMU 订阅回调。运行后发现 IMU 回调竟一次也没有被触发！',
    question: '从 rclcpp 源码层看，导致订阅回调被彻底饿死的根因是？',
    options: [
      'DDS 底层丢弃了所有 IMU UDP 报文',
      '经典 SingleThreadedExecutor::get_next_executable() 严格按先 Timer 后 Subscription 轮询，高频超时 Timer 每次都就绪拦截了订阅分支',
      'ROS 2 禁止在同一个节点里同时创建 Timer 和 Subscription',
      'Linux 内核默认把 Subscription 线程挂起了',
    ],
    correctIndex: 1,
    explanation: '经典执行器在 get_next_ready_executable() 中硬编码先查 Timer；当 Timer 周期 ≤ 回调耗时，每次循环 Timer 都处于就绪态从而 100% 饿死 Subscription。切换为基于 FIFO 队列的 EventsExecutor 或独立线程隔离即可解决。',
  },
  {
    id: 'ros2-q2-cbg',
    relatedSlideIndex: 3,
    courseTag: 'ROS 2 Arch',
    scenario: '你在 MultiThreadedExecutor 的一个默认回调组（MutuallyExclusive）里的 Timer 回调中，同步调用并等待同一个节点另一个 Service Client 的返回结果，程序瞬间永久卡死。',
    question: '造成该死锁的底层原因与正确解法是？',
    options: [
      'Service 底层不支持跨线程调用',
      '默认 MutuallyExclusive 组用原子标志 can_be_taken_from 限制同时只进 1 个线程，响应回调进不了同一组导致自死锁；应把 Client 放入独立回调组或用异步回调',
      '必须把 MultiThreadedExecutor 改成 SingleThreadedExecutor',
      '把 QoS 从 RELIABLE 改成 BEST_EFFORT 即可解锁',
    ],
    correctIndex: 1,
    explanation: 'MutuallyExclusive 回调组在执行期间将 can_be_taken_from_ 置为 false，导致线程池中其他空闲线程也无法执行同组内的 Service 响应回调。分离回调组或改用 Reentrant 即可解除死锁。',
  },
  {
    id: 'ros2-q3-qos',
    relatedSlideIndex: 7,
    courseTag: 'DDS Core',
    scenario: '激光雷达驱动以 BEST_EFFORT + VOLATILE 发布 /scan 话题，你的避障节点使用默认 QoS（RELIABLE + VOLATILE）订阅 /scan。用 ros2 topic list 能看到话题，程序也没报错，但回调永远收不到一帧数据。',
    question: '按照 OMG DDS RxO（Requested vs Offered）匹配源码，真正原因是？',
    options: [
      '两节点必须用相同的 ROS_DOMAIN_ID 以外的专属密码',
      'Writer 提供的 BEST_EFFORT 低于 Reader 要求的 RELIABLE（不满足 Offered ≥ Requested），SEDP 阶段静默拒绝建立数据通道',
      'VOLATILE 模式只能发一次数据，后面就断开了',
      '激光雷达话题名不能叫 /scan',
    ],
    correctIndex: 1,
    explanation: 'DDS RxO 偏序规定写端保障必须 ≥ 读端要求。BEST_EFFORT < RELIABLE 导致 qos_match_mask_p 返回 false，静默不连接。将读端改为 rclcpp::SensorDataQoS()（BEST_EFFORT）即可立刻恢复数据。',
  },
  {
    id: 'ros2-q4-whc',
    relatedSlideIndex: 6,
    courseTag: 'DDS Core',
    scenario: '某个高频相机发布者配置了 RELIABLE + KEEP_LAST(depth=2)，在弱网下第 3 帧丢包，且在读端 ACKNACK 到达前发布者又迅速连续发布了第 4、5、6 帧。',
    question: '此时 CycloneDDS 的 WriterHistoryCache (WHC) 会发生什么？',
    options: [
      'WHC 会无限扩容内存直到把第 3 帧永久存住',
      '由于 KEEP_LAST(depth=2) 缓存过浅，第 3 帧在被确认前已被新帧淘汰覆盖，写端无法重传只能下发 GAP 通知读端跳过',
      '写端会自动把传输协议切换成 HTTP',
      '读端会自动伪造一帧第 3 帧数据填补空缺',
    ],
    correctIndex: 1,
    explanation: 'KEEP_LAST(k) 限制每个实例在 WHC 中最多保留最近 k 个样本；若 depth 小于网络 RTT 窗口内的在途帧数，未确认样本会被提前驱逐导致无法重传。',
  },
  {
    id: 'ros2-q5-zerocopy',
    relatedSlideIndex: 9,
    courseTag: 'Real-Time',
    scenario: '为了让两个独立进程高速传输 4MB 密集点云 sensor_msgs/msg/PointCloud2（内含动态 std::vector<uint8_t> data），工程师直接调用了 Iceoryx 的 borrow_loaned_message()，却发现 CPU 拷贝带宽丝毫没降！',
    question: 'ROS 2 跨进程零拷贝为何在此失效？',
    options: [
      '共享内存单块最大不能超过 1MB',
      '标准 borrow_loaned_message() 依赖 rosidl 的 is_pod 定长约束；含动态堆指针的 std::vector 无法跨进程直接映射，退化回普通序列化拷贝',
      '点云数据必须先压缩成 JPEG 才能用共享内存',
      'C++ 编译器自动优化掉了共享内存调用',
    ],
    correctIndex: 1,
    explanation: 'std::vector 内部指向发布者私有堆地址，其他进程无法解引用。跨进程真零拷贝要么改用定长 POD 数组结构体，要么借助 Agnocast 等核外机制，或者把节点合入同进程走 IntraProcessManager unique_ptr。',
  },
  {
    id: 'ros2-q6-zenoh',
    relatedSlideIndex: 10,
    courseTag: 'Real-Time',
    scenario: '25 台移动机器人接入同一个工厂 Wi-Fi 运行默认 DDS 配置，刚一开机整个无线网络延迟飙升至秒级，大量节点频繁互报超时离线。',
    question: '根本原因以及 ROS 2 社区新一代 rmw_zenoh_cpp 如何破解这一难题？',
    options: [
      '25 台机器人把 Wi-Fi 的 IP 地址池用光了',
      'DDS 默认 SPDP/SEDP 组播在 Wi-Fi 低速率基础信道上呈 O(N²) 洪泛塞爆空口；rmw_zenoh 通过节点单播接入 Router 路由，将发现流量压成线性 O(N) 并彻底消除无线组播',
      'rmw_zenoh 把所有数据都改用蓝牙广播发送',
      '只需把所有话题改成 KEEP_ALL 就能消除无线拥塞',
    ],
    correctIndex: 1,
    explanation: 'Wi-Fi 组播强制以 1–6 Mbps 最低速率发包，DDS O(N²) 发现风暴极易吃满空口时间。rmw_zenoh_cpp 使用单播 Session 向 zenohd Router 注册极简 KeyExpr，发现流量降幅超 95%。',
  },
];

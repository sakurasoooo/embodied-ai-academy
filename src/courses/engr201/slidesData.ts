import type { QuizQuestion, SlideDefinition } from '../../types/course';

export const ENGR_SLIDES: SlideDefinition[] = [
  {
    id: 'overview',
    index: 1,
    courseTag: 'Overview',
    title: '具身智能的“电世界”：从算法到物理硬件',
    subtitle: '以 OSU ENGR 201–203 三门电气基础课为骨架，打通移动机器人与智能硬件的底层物理规律',
    keyTakeaways: [
      'ENGR 201（直流线性电路与运放）：掌握 24V 配电、电气隔离接口、分压阻抗与传感器信号放大。',
      'ENGR 202（交流相量与无源滤波）：看懂复阻抗 Z(jω) 与波特图，滤除机械抖动与电机 PWM 高频噪声。',
      'ENGR 203（瞬态与拉普拉斯 s 平面）：理解感性反峰保护、总线振铃阻尼，无缝衔接机器人控制理论。',
    ],
    engineeringLink: {
      badge: '全机映射',
      title: '点击左侧 3D 移动机器人或下方按钮，切换高亮三大电路子系统',
      summary:
        '任何控制指令 `publish(cmd_vel)` 离开控制器引脚后，最终都会变成真实的电压、电流、磁场与动态响应。',
    },
    studyNotes: {
      softwareAnalogy:
        '如果把自主移动机器人看作一个分布式系统：ENGR 201 是静态供电与接口抽象，ENGR 202 是频域带宽滤波，ENGR 203 则是时序竞争与动态收敛。',
      osuReference: 'OSU Catalog: ENGR 201 (3cr) → ENGR 202 (3cr) → ENGR 203 (3–4cr) Electrical Fundamentals I–III',
      pitfallWarning:
        '切忌把物理导线当成“零延迟、零阻抗、无限电流”的理想变量——接上 24V 感性负载或长距离工业总线时，寄生参数与反峰会直接暴露出来。',
    },
    cameraPosition: [5.1, 3.1, 5.4],
    cameraTarget: [0, 0.45, 0],
  },
  {
    id: 'ohm-power',
    index: 2,
    courseTag: 'ENGR 201',
    title: '电压、电流、功率与欧姆定律',
    subtitle: '不只是 V = IR：真正决定硬件会不会过热冒烟的是焦耳热功率 P = V² / R',
    keyTakeaways: [
      '电压 V 是电势差（推动电荷的压力），电流 I 是电荷流速，电阻 R 决定限流能力与耗散功率。',
      '普通贴片/插件碳膜电阻额定功率仅 0.25W（1/4W），超过即剧烈发热甚至烧毁开路。',
      '试着把左侧电压拉到 24V、电阻降到 100Ω，观察 3D 色环电阻过热发红告警！',
    ],
    engineeringLink: {
      badge: '工程案例 · 电梯模块',
      title: '24V 电梯接口板光耦限流电阻怎么算？',
      summary:
        '以典型 24V 电梯外呼接口为例：驱动光耦原边（约需 10mA）若误用 100Ω 电阻，功耗高达 5.76W 秒烧；选 2.2kΩ 时电流约 10.4mA、功耗仅 0.24W（工程上留 2 倍余量选 0.5W 封装）。',
    },
    studyNotes: {
      softwareAnalogy:
        '电压类似水塔水位（势能），电流类似吞吐量（Throughput），功率 P = VI 则是计算节点的 TDP 热设计功耗——跑太快不限流就会热熔断。',
      osuReference: 'ENGR 201 Week 1–2: Charge, Current, Voltage, Power & Passive Sign Convention',
      pitfallWarning:
        '选电阻时不能只看阻值 R！同样是 100Ω，0402 贴片仅扛 0.0625W，而 2512 功率电阻能扛 1W；实际选型功率通常需留 ≥ 50% 降额余量。',
    },
    cameraPosition: [0, 2.8, 6.5],
    cameraTarget: [0, 0.15, 0],
  },
  {
    id: 'kcl-kvl',
    index: 3,
    courseTag: 'ENGR 201',
    title: 'KCL & KVL：电路拓扑的图论本质',
    subtitle: '用“有向图流守恒”与“环路势能和为零”直觉理解节点分析与网孔分析',
    keyTakeaways: [
      'KCL（基尔霍夫电流定律）：任一节点流入电流等于流出电流（即图论网络流的流量守恒）。',
      'KVL（基尔霍夫电压定律）：沿任意闭合环路走一圈，电势升降代数和为 0（无旋势场性质）。',
      '并联支路共享同一母线电压，阻值越小的重负载分走越大的电流，总电流叠加考验主电源与线径。',
    ],
    engineeringLink: {
      badge: '工程案例 · 移动机器人',
      title: '24V 移动配送机器人主母线并联配电预算',
      summary:
        '计算单元、LiDAR 与双轮电机并联在 24V 电池母线上，按 KCL 总电流 I_total = I_compute + I_motor。电机堵转瞬时等效电阻骤降、电流飙升，若供电余量不足会把计算板一起拉掉电重启。',
    },
    studyNotes: {
      softwareAnalogy:
        '电路仿真器（SPICE）底层就是把 KCL/KVL 写成稀疏线性方程组 G·V = I（修正节点法 MNA），本质上是求解图拉普拉斯矩阵。',
      osuReference: 'ENGR 201 Week 3–4: Kirchhoff Laws, Nodal Analysis & Mesh Analysis',
      pitfallWarning:
        '计算域（控制主板）和动力域（轮毂电机）虽然并联在同一块电池上，但在 PCB 和线束上推荐星型单点接地，避免大电流回流路径抬高主控地电位。',
    },
    cameraPosition: [3.2, 3.6, 5.8],
    cameraTarget: [0, 0.2, 0],
  },
  {
    id: 'divider-thevenin',
    index: 4,
    courseTag: 'ENGR 201',
    title: '分压器、负载效应与戴维南等效',
    subtitle: '把任意复杂线性网络封装成一个“电压源 V_th + 内阻 R_th”的标准接口',
    keyTakeaways: [
      '空载分压公式 V_out = V_in · R2 / (R1 + R2) 只在后级不取电流（R_load = ∞）时严格成立。',
      '戴维南等效揭示真相：分压点对外呈现出输出内阻 R_th = R1 ∥ R2，接入负载后电压立刻坍塌。',
      '切换「原电路 ↔ 戴维南等效黑盒」并调低负载阻值，亲眼看 3.1V 信号如何被拉垮！',
    ],
    engineeringLink: {
      badge: '工程案例 · 电梯模块',
      title: '电梯 24V 楼层电平分压送进 MCU ADC 的阻抗陷阱',
      summary:
        '案例：读取电梯模块 24V 楼层信号时，若把分压电阻选成 1MΩ / 150kΩ，会导致 R_th 高达 130kΩ，远超 MCU ADC 推荐源阻抗（<10kΩ），采样电容充不满造成电压读数严重偏低。',
    },
    studyNotes: {
      softwareAnalogy:
        '戴维南等效就是硬件界的“接口封装（Interface Abstraction）”：不管内部有 2 个还是 200 个线性元件，从两个端口往里看，对外行为等价于 2 个参数 (V_th, R_th)。',
      osuReference: 'ENGR 201 Week 5–6: Superposition, Source Transformation, Thevenin & Norton Theorems',
      pitfallWarning:
        '想把高阻分压信号无损送给后级负载？不要只改电阻，可以在中间插一级“电压跟随器（运放缓冲器）”，把等效输出阻抗降到接近 0Ω。',
    },
    cameraPosition: [0.2, 2.8, 6.2],
    cameraTarget: [0, 0.1, 0],
  },
  {
    id: 'opto-isolation',
    index: 5,
    courseTag: 'ENGR 201',
    title: '光耦隔离与干接点：高可靠接口的电气边界',
    subtitle: '工业控制黄金准则：主控侧掉电、死机或浪涌时，执行端互不干扰且处于安全释放态',
    keyTakeaways: [
      '电气隔离（Galvanic Isolation）：24V 工业负载侧与 3.3V MCU 侧在 PCB 上开槽断开铜箔、不共地，通过光耦光子与继电器磁场跨槽传信。',
      '无源常开干接点（NO Dry Contact）：仅提供纯物理通断开关，不向外接系统倒灌电压，彻底隔断地环路干扰。',
      '点击「注入故障：MCU 断电死机」，验证常开触点自动弹出，外部 24V 回路瞬间恢复安全断开态！',
    ],
    engineeringLink: {
      badge: '工程案例 · 电梯模块',
      title: '机器人与楼宇电梯按钮接口为什么采用光耦 + 常开干接点？',
      summary:
        '强电电梯按钮回路与 3.3V 机器人通信板之间存在明显地电位差与浪涌干扰；采用光耦隔离 + 常开无源干接点，既阻断地环路，又能保证控制板掉电时触点物理释放、互不锁死。',
    },
    studyNotes: {
      softwareAnalogy:
        '电气隔离就是硬件沙箱（Sandbox / Air-Gap）：两个域之间没有任何共享内存（共地导线），只能通过单向异步消息（光子脉冲 / 机械触点）交互，阻断故障传播。',
      osuReference: 'ENGR 201 Practical Extension → Bridge to ECE 322 & Industrial Interface Isolation',
      pitfallWarning:
        '不要轻易把强电变频/电机侧的 GND 与低压控制板的 GND 直接短接，大电流地环路共模浪涌极易损坏低压 MCU 和通信收发器。',
    },
    cameraPosition: [0, 4.1, 6.6],
    cameraTarget: [0, 0.2, 0],
  },
  {
    id: 'op-amp',
    index: 6,
    courseTag: 'ENGR 201',
    title: '运算放大器（Op-Amp）：“虚短虚断”与信号调理',
    subtitle: '把毫伏级微弱传感器信号线性放大到 ADC 满量程，同时警惕电源轨削波',
    keyTakeaways: [
      '理想运放在负反馈下遵循两条黄金法则：虚短（V+ ≈ V-）与虚断（输入端几乎不吸收电流 I+ ≈ I- ≈ 0）。',
      '仅靠两颗外接电阻比值 R_f / R_in 就能精确设定放大倍数，反相（-R_f/R_in）、同相（1 + R_f/R_in）与差分模式各司其职。',
      '输出电压永远无法超越供电电源轨 ±V_rail——调高增益或输入幅值，在示波器上直观看见平顶削波（Saturation Clipping）！',
    ],
    engineeringLink: {
      badge: '电机电流采样',
      title: '机器人关节/轮毂电机 10mΩ 采样电阻的堵转电流检测',
      summary:
        '电机跑 5A 时采样电阻上仅产生 50mV 压降，直接进 3.3V ADC 分辨率极差；用差分运放放大 40 倍到 2.0V 即可精准实现力矩估算与过流保护。',
    },
    studyNotes: {
      softwareAnalogy:
        '运放负反馈就像一个极高增益的硬件比例控制器：只要输出还没撞到供电天花板（clamp），它就会实时调节 V_out 强迫误差 (V+ - V-) 归零。',
      osuReference: 'ENGR 201 Week 7–8: Ideal Operational Amplifiers, Inverting/Non-Inverting/Difference Circuits',
      pitfallWarning:
        '单电源（0V~3.3V）系统选型应优先使用 Rail-to-Rail（轨到轨）运放，否则输出在接近 0V 或满量程时会提前饱和失真。',
    },
    hasScope: true,
    cameraPosition: [0, 2.9, 5.5],
    cameraTarget: [0, 0.1, 0],
  },
  {
    id: 'ac-phasor',
    index: 7,
    courseTag: 'ENGR 202',
    title: '正弦稳态与相量（Phasor）：把微积分变成旋转向量',
    subtitle: '经典几何直觉：正弦波只是复平面上匀速旋转向量的虚部投影',
    keyTakeaways: [
      '在正弦激励下，微分 d/dt 等价于乘以 jω（逆时针旋转 90°），微积分方程瞬间退化为复数欧姆定律 V = I · Z(jω)。',
      '纯电阻 R：电流与电压同相（0°）；纯电感 L（Z = jωL）：电流滞后电压 90°；纯电容 C（Z = 1/jωC）：电流超前电压 90°。',
      '旋转左侧 3D 复平面视角，正看是相量圆、侧看是时域正弦波，切换 R / L / C 观察 90° 相移！',
    ],
    engineeringLink: {
      badge: '电机与高频总线',
      title: '为什么直流万用表测不准电机绕组与高速信号线缆的交流阻抗？',
      summary:
        '无刷电机绕组是强感性负载，频率越高感抗 ωL 越大；高速通信线缆的寄生电容则在高频下呈现低容抗 1/(ωC)，将高频分量衰减到地。',
    },
    studyNotes: {
      softwareAnalogy:
        '相量变换本质上是把时域微分做了一次单频点傅里叶变换（FFT 的单个 bin）：用复数 (幅值, 相位) 两个浮点数即可完整编码整条正弦波。',
      osuReference: 'ENGR 202 Week 1–3: Sinusoids, Phasors, Complex Impedance & Steady-State AC Analysis',
      pitfallWarning:
        '切记口诀 “ELI the ICE man”：电感 L 里电压 E 超前电流 I（电流滞后 90°）；电容 C 里电流 I 超前电压 E（电流超前 90°）。',
    },
    hasScope: true,
    cameraPosition: [2.2, 2.4, 7.1],
    cameraTarget: [0.3, 0.15, 0],
  },
  {
    id: 'rc-filter-bode',
    index: 8,
    courseTag: 'ENGR 202',
    title: '无源 RC 滤波器与波特图（Bode Plot）',
    subtitle: '把频率当成“阀门”：放行低频有效信号，按 -20 dB/十倍频程狠狠衰减高频噪声',
    keyTakeaways: [
      '低通滤波（RC 串联取电容电压）在高频时电容趋近短路，把噪声泄放到地；高通滤波互换 R、C 位置则阻断直流偏移。',
      '特征截止频率 f_c = 1 / (2πRC) 处，幅值跌至 0.707 倍（即 -3.01 dB，功率减半），相移恰好 ±45°。',
      '拖动 R 和 C 移动左下角波特图的橙色 f_c 线，切换时域示波器即可看到高频毛刺被瞬间压平！',
    ],
    engineeringLink: {
      badge: '工程案例 · 按钮消抖',
      title: '电梯按钮机械弹跳与电机 PWM 干扰的前端模拟拦截',
      summary:
        '机械按键或限位开关按下瞬间会产生 5–20ms 高频毛刺；在输入端加一级 RC 低通滤波（如 10kΩ + 1μF，f_c ≈ 16Hz），就能在进入 MCU 中断前先衰减掉绝大部分高频噪声。',
    },
    studyNotes: {
      softwareAnalogy:
        '一阶 RC 低通滤波器的离散化版本，正是数字信号处理里最常用的指数移动平均（EMA）：`y[n] = α·x[n] + (1-α)·y[n-1]`。',
      osuReference: 'ENGR 202 Week 8–10: Passive Frequency-Selective Circuits, Transfer Functions & Bode Plots',
      pitfallWarning:
        '截止频率 f_c 不是越低越好！过低的 f_c 会带来显著相位滞后（最多 -90°）和响应变慢——在闭环机器人控制里，相位滞后会降低相位裕度甚至引发震荡。',
    },
    hasScope: true,
    cameraPosition: [0, 2.6, 5.8],
    cameraTarget: [0, 0, 0],
  },
  {
    id: 'rc-transient',
    index: 9,
    courseTag: 'ENGR 203',
    title: '一阶 RC 瞬态与时间常数 τ：方波为何变圆角',
    subtitle: '电容电压不能突变！充放电按指数规律爬升，1τ 达 63.2%，5τ 才算稳定',
    keyTakeaways: [
      '阶跃激励下电容电压遵循 v_C(t) = V · (1 - e^{-t/τ})，其中时间常数 τ = R · C 决定了系统“反应有多慢”。',
      '经过 1τ 达到终值的 63.2%，3τ 达到 95.0%，工程上通常以 5τ（99.3%）作为信号建立完成（Settling）的判据。',
      '增大线缆电阻 R 或寄生电容 C，观察 3D 电容极板充电变慢以及示波器上升沿被拖成圆角！',
    ],
    engineeringLink: {
      badge: 'I²C / 串口边沿',
      title: '为什么 I²C 线拉长超过 1 米就容易通信失败？',
      summary:
        '长导线自带几百 pF 寄生电容，与 10kΩ 上拉电阻构成 RC 延迟（τ 达微秒级），把 400kHz 的方波上升沿拖成斜坡，导致从机采样时刻高电平还没越过逻辑阈值。',
    },
    studyNotes: {
      softwareAnalogy:
        '时间常数 τ 就像分布式系统里的状态收敛延迟——它给物理信号强加了一个不可逾越的带宽上限（10%–90% 上升时间 t_r ≈ 2.2τ）。',
      osuReference: 'ENGR 203 Week 1–2 (also intro in 201): First-Order RC/RL Source-Free & Step Transient Responses',
      pitfallWarning:
        '调试 I²C 或长距离串口丢包时，第一时间用示波器观察波形上升沿是否被拉圆——减小上拉电阻或降低通信波特率通常立竿见影。',
    },
    hasScope: true,
    cameraPosition: [0, 2.6, 5.6],
    cameraTarget: [0, 0, 0],
  },
  {
    id: 'inductor-flyback',
    index: 10,
    courseTag: 'ENGR 203',
    title: '电感瞬态与续流二极管：继电器断开瞬间的千伏反峰',
    subtitle: '电感电流不能突变！强行拉断感性电流时，v = L · di/dt 会放出高压尖峰击穿开关管',
    keyTakeaways: [
      '电感把能量存在磁场中（E = ½ L I²）；当 MOSFET 瞬间关断，di/dt 极大，线圈会产生反向高压尖峰试图维持电流继续流动。',
      '反并联一颗续流二极管（Flyback Diode，如 1N4007 / SS14）后，断电瞬间线圈电流经二极管温和闭环泄放，开关端电压被安全钳位在 V_cc + 0.7V。',
      '先带二极管点击「断开继电器开关」，再点击「拔掉续流二极管」重测，亲眼见证 900V+ 高压击穿尖峰！',
    ],
    engineeringLink: {
      badge: '工程案例 · 继电器保护',
      title: '电梯外呼继电器线圈与电机抱闸为何必焊续流二极管？',
      summary:
        '一颗 24V 继电器线圈（100mH / 200mA）断电瞬间若无续流二极管，反峰极易飙破数百伏，不仅击穿驱动 MOSFET，还会通过电源耦合导致主控芯片随机复位。',
    },
    studyNotes: {
      softwareAnalogy:
        '电感电流就像高速运动物体的动量——不能用一堵无限硬的墙（瞬间断开回路）让它在 0 微秒内停下；续流二极管就是专门修建的能量缓冲泄放通道。',
      osuReference: 'ENGR 203 Week 2–3: Inductor V-I Dynamics, Energy Continuity & Inductive Switching Transients',
      pitfallWarning:
        '续流二极管极性绝对不能焊反（阴极白环接电源正极 +24V，阳极接开关管漏极）！焊反通电瞬间会直接造成电源短路。',
    },
    hasScope: true,
    cameraPosition: [0.4, 3.0, 5.8],
    cameraTarget: [0, 0.1, 0],
  },
  {
    id: 'rlc-laplace',
    index: 11,
    courseTag: 'ENGR 203',
    title: '二阶 RLC、拉普拉斯 s 平面与阻尼比 ζ',
    subtitle: '从电路到机器人控制的终极桥梁：极点在复平面左半边的位置决定了所有二阶系统的性格',
    keyTakeaways: [
      '拉普拉斯变换将二阶微分方程化为传递函数 H(s) = ω₀² / (s² + 2ζω₀s + ω₀²)，分母的根（极点 Poles）唯一决定动态响应。',
      '拖动阻尼比 ζ 观察 3D s 平面极点尖峰移动：ζ < 1 共轭复极点引发欠阻尼振铃（Overshoot）；ζ = 1 临界阻尼最快无超调；ζ > 1 过阻尼迟缓。',
      '极点只要还在左半平面（Re(s) < 0）系统就收敛稳定；一旦越过虚轴进入右半平面，系统将指数发散失控！',
    ],
    engineeringLink: {
      badge: '工程案例 · 总线与控制',
      title: '井道长线 RS-485 终端电阻消振铃 = 移动机器人底盘调 PID 的阻尼 D 项',
      summary:
        '长距离 RS-485 线的分布电感与电容构成二阶 RLC，未匹配 120Ω 终端电阻时 ζ 过小导致信号振铃误码；同样地，移动机器人路径跟踪调 PID 时，增大微分 D 就是把复极点往负实轴压以抑制超调。',
    },
    studyNotes: {
      softwareAnalogy:
        's 平面极点就是动态系统的“行为指纹”：横坐标 Re(s) 决定衰减速度（多快停稳），纵坐标 Im(s) 决定振荡频率（抖多快）。看懂这张图，后续学控制理论和机器人动力学将事半功倍。',
      osuReference: 'ENGR 203 Week 4–9: Second-Order RLC Transients, Laplace Transform, Transfer Functions & Poles/Zeros',
      pitfallWarning:
        '工程上并非总追求 ζ = 1：许多伺服控制与高速接口会选取 ζ ≈ 0.707（最优二阶阻尼，超调仅 4.3%，但响应速度明显快于临界阻尼）。',
    },
    hasScope: true,
    cameraPosition: [4.8, 3.8, 5.4],
    cameraTarget: [-0.4, 0.2, 0],
  },
  {
    id: 'capstone-quiz',
    index: 12,
    courseTag: 'Capstone',
    title: '工程排障通关自测 & 具身智能进阶地图',
    subtitle: '检验是否真正吃透 ENGR 201–203：6 道来自机器人与嵌入式调试现场的硬核排障题',
    keyTakeaways: [
      '答错任意题目可一键跳回对应 3D 交互实验页亲手调参验证。',
      '通关后即可进入下一阶段：OSU ECE 322/473（半导体与嵌入式系统）及现代机器人学课程。',
    ],
    engineeringLink: {
      badge: '通关标准',
      title: '目标得分 ≥ 5 / 6：建立完整的电路直觉与硬件排障思维',
      summary:
        '当你能够自觉运用功率预算、戴维南内阻、电气隔离、截止频率、续流泄放与阻尼比去定位硬件异常时，ENGR 201–203 就算真正掌握。',
    },
    studyNotes: {
      softwareAnalogy:
        '这 6 道题是一套“硬件排障单元测试”——全部通过后，再上手实际开发板、示波器和逻辑分析仪调试会顺手很多。',
      osuReference: 'Synthesis of OSU ENGR 201 + 202 + 203 → Next: ECE 322, ECE 473, EECS 149, AA 274A',
      pitfallWarning:
        '理论测试通关后，强烈建议配合万用表与入门级逻辑分析仪在实验面包板上实测一次 RC 充放电与继电器反峰波形，让直觉与实物彻底对齐。',
    },
    cameraPosition: [6.0, 3.5, 6.4],
    cameraTarget: [0, 0.45, 0],
  },
];

export const ENGR_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1-ohm',
    relatedSlideIndex: 1,
    courseTag: 'ENGR 201',
    scenario: '在 24V 直流供电的指示灯回路上，误将一颗常见的 1/4W (0.25W) 100Ω 电阻直接跨接在 24V 两端。',
    question: '上电瞬间最可能发生什么现象？',
    options: [
      '正常工作，电流约 24mA，电阻微温',
      '功率达到 5.76W，远超 0.25W 额定值，电阻几秒内发红冒烟烧毁',
      '电阻自动限流在 0.25W 安全功率，不会损坏',
      '电压会因为电阻太小而自动降为 3.3V',
    ],
    correctIndex: 1,
    explanation: '由欧姆定律与功率公式：I = 24V / 100Ω = 0.24A，P = V²/R = 576 / 100 = 5.76W，超过 0.25W 额度 23 倍，必然迅速过热烧毁。',
  },
  {
    id: 'q2-thevenin',
    relatedSlideIndex: 3,
    courseTag: 'ENGR 201',
    scenario: '用 R1 = 100kΩ 和 R2 = 15kΩ 对 24V 工业信号做分压，空载算得 3.13V，但接到等效输入阻抗仅 20kΩ 的采集口后，读数跌到约 1.9V。',
    question: '按照戴维南等效原理，电压被拉垮的根本原因是？',
    options: [
      '24V 供电电源功率不足，电压塌陷了',
      '分压器的戴维南内阻 R_th = R1∥R2 ≈ 13kΩ 与 20kΩ 负载形成二次分压，导致严重负载效应',
      '电阻在直流下产生了感抗',
      'ADC 只能采集交流电信号',
    ],
    correctIndex: 1,
    explanation: 'R_th = (100k×15k)/(115k) ≈ 13.04kΩ。接入 20kΩ 负载后，实际输出 = 3.13 × 20/(13.04+20) ≈ 1.89V。解决方法是降低分压电阻值或增加运放电压跟随器缓冲。',
  },
  {
    id: 'q3-isolation',
    relatedSlideIndex: 4,
    courseTag: 'ENGR 201',
    scenario: '在工业控制系统中，需要用 3.3V 低压 MCU 控制外部 24V 强电负载，同时要求 MCU 掉电或故障时外部电路安全断开且不互相引入地环路干扰。',
    question: '哪种硬件接口方案在电气上最可靠？',
    options: [
      '把 24V 信号直接接入 MCU GPIO 引脚靠软件限流',
      '强电与低压 MCU 共地直连，仅靠软件看门狗防错',
      'PCB 物理隔离槽 + 光耦信号隔离 + 常开（NO）无源干接点继电器，掉电即物理释放',
      '串联一颗大容量电容直接驱动强电负载',
    ],
    correctIndex: 2,
    explanation: '光耦隔离与常开无源干接点继电器在物理上切断了强弱电共地连接，既阻断地环路共模浪涌，又在 MCU 断电瞬间确保触点回到常开安全状态。',
  },
  {
    id: 'q4-bode',
    relatedSlideIndex: 7,
    courseTag: 'ENGR 202',
    scenario: '机器人限位开关/按键输入信号（人工或机械触发频率 < 5Hz）混入了 500Hz 以上的触点抖动和电机 PWM 高频噪声。',
    question: '要设计一阶无源 RC 低通滤波器保留低频有效信号并大幅滤除高频毛刺，截止频率 f_c 选在哪个区间最合理？',
    options: [
      'f_c ≈ 0.1 Hz（越低越好，完全无噪声）',
      'f_c ≈ 15–30 Hz（高于有效信号频带，同时对 500Hz 以上高频衰减 > 24dB）',
      'f_c ≈ 10 kHz（保证所有频率完全不失真）',
      '改用高通滤波器滤除低频信号',
    ],
    correctIndex: 1,
    explanation: 'f_c = 1/(2πRC) 设在 15–30Hz（例如 10kΩ + 1μF 得 15.9Hz），5Hz 信号几乎无衰减且响应迅速，而 500Hz+ 高频干扰处于 -20dB/dec 衰减斜坡上被显著压制。',
  },
  {
    id: 'q5-flyback',
    relatedSlideIndex: 9,
    courseTag: 'ENGR 203',
    scenario: '用一颗耐压 60V 的 N-MOSFET 驱动 24V 继电器线圈。吸合断开几次后 MOSFET 击穿短路，且断开瞬间单片机经常意外复位。',
    question: '按 ENGR 203 电感动态特性，最可能遗漏了哪个关键元件？',
    options: [
      '漏焊了与继电器线圈反并联的续流二极管（Flyback Diode），断开时 L·di/dt 产生数百伏反峰击穿了管子',
      '漏焊了串联在线圈里的 10MΩ 限流电阻',
      '24V 超过了 60V MOSFET 的耐压值',
      '固件代码里没有加软件延时',
    ],
    correctIndex: 0,
    explanation: '继电器线圈是感性负载，电流不能突变。MOSFET 瞬间关断时极高的 di/dt 引发高压反峰；在线圈两端反并联续流二极管可将尖峰安全钳位在 V_cc + 0.7V。',
  },
  {
    id: 'q6-rlc',
    relatedSlideIndex: 10,
    courseTag: 'ENGR 203',
    scenario: '长距离 60 米 RS-485 工业通信总线末端未接匹配电阻，用示波器抓取差分方波发现每次跳变沿后面都跟着剧烈衰减震荡（振铃），导致 CRC 频繁校验失败。',
    question: '用二阶 RLC 与拉普拉斯 s 平面视角分析，加装 120Ω 终端电阻的物理本质是？',
    options: [
      '把系统极点推到右半平面（Re(s) > 0）以增强信号能量',
      '降低系统阻尼比 ζ，让振荡频率变得更高',
      '增大等效阻尼比 ζ（将共轭复极点向负实轴靠拢），抑制欠阻尼振铃与信号反射',
      '将交流差分信号转成纯直流',
    ],
    correctIndex: 2,
    explanation: '线缆分布电感 L 与寄生电容 C 形成二阶欠阻尼系统（ζ 过小导致振铃）；在总线两端匹配 120Ω 终端电阻既消除特征阻抗反射，也增大阻尼比 ζ 压平过冲振铃。',
  },
];

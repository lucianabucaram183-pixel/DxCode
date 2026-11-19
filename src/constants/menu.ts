import {
  Home,
  Users,
  BarChart3,
  Landmark,
  Settings2,
  Network,
  MonitorSmartphone,
  ShieldAlert,
  Settings,
  QrCode,
  UsersRound,
  Wallet,
  GraduationCap,
  Sparkles,
  Megaphone,
  Package,
  FileText,
  UserCheck,
  ClipboardList,
  UserMinus,
  FileEdit,
  ShoppingCart,
  Box,
  Store,
  Smartphone,
  Image as ImageIcon,
  ScanLine,
  Menu,
  ListChecks,
  LayoutDashboard,
  ClipboardCheck,
  Wrench,
  ShoppingBag,
  BookOpen,
  CircleDollarSign,
  CreditCard,
  Award,
  Percent,
  ArrowRightLeft,
  Sprout,
  Boxes,
  Plus,
  Download,
  Receipt,
  AppWindow,
  ShieldCheck,
  Tag,
  History,
  FileSpreadsheet,
  Activity,
  CalendarCheck2,
  TrendingUp,
  BadgeDollarSign,
  HandCoins,
  Volume2,
} from 'lucide-react';

export interface MenuItem {
  path: string;
  name: string;
  icon: any;
  children?: MenuItem[];
}

export const menuItems: MenuItem[] = [
  { path: '/', name: '首页', icon: Home },
  { 
    path: '/team', 
    name: '组织架构管理', 
    icon: UsersRound,
    children: [
      { path: '/team', name: '团队管理', icon: UsersRound },
      { path: '/team/transfer-audit', name: '转移审核', icon: ClipboardCheck },
      { path: '/team/member-log', name: '成员操作日志', icon: ClipboardList },
    ]
  },
  {
    path: '/bank-activity',
    name: '银行活动管理',
    icon: Landmark,
    children: [
      { path: '/bank-activity/merchants', name: '活动商户', icon: Store },
      { path: '/bank-activity/guyue-merchants', name: '谷雨计划活动报名商户', icon: Sprout },
      { path: '/bank-activity/policies', name: '银行政策', icon: FileSpreadsheet },
      { path: '/bank-activity/tags', name: '活动标签', icon: Tag },
      { path: '/bank-activity/subsidies', name: '商户补贴', icon: CircleDollarSign },
      { path: '/bank-activity/quota-changes', name: '额度包变更记录', icon: History },
    ],
  },
  { 
    path: '/audit', 
    name: '审核管理', 
    icon: ClipboardCheck,
    children: [
      { path: '/merchant/initial-review', name: '商户预检', icon: UserCheck },
      { path: '/merchant/review-records', name: '审核记录', icon: ClipboardList },
      { path: '/merchant/info-change-review', name: '商户资料变更审核', icon: FileEdit },
      { path: '/audit/batch-review-records', name: '批量审核表', icon: ListChecks },
    ]
  },
  { 
    path: '/merchant', 
    name: '商户管理', 
    icon: Users,
    children: [
      { path: '/merchant/list', name: '商户列表', icon: FileText },
      { path: '/merchant/channel-switch', name: '切换通道商户', icon: ArrowRightLeft },
      { path: '/merchant/xingye-anomaly', name: '兴业异常商户表', icon: ShieldAlert },
      { path: '/merchant/operation-log', name: '商户资料变更记录', icon: ClipboardList },
      { path: '/merchant/clear-records', name: '清除商户表', icon: UserMinus },
    ]
  },
  { 
    path: '/transaction', 
    name: '交易管理', 
    icon: Receipt,
    children: [
      { path: '/transaction/data-monitor', name: '谷雨计划数据监控', icon: Activity },
      { path: '/transaction/gtgy-details', name: '国通-GY交易明细表', icon: FileSpreadsheet },
    ]
  },
  { 
    path: '/data-analysis', 
    name: '数据分析', 
    icon: BarChart3,
    children: [
      { path: '/data-analysis/network-entry', name: '入网统计表', icon: FileText },
      { path: '/data-analysis/locked-customer', name: '锁客数据统计表', icon: UserCheck },
      { path: '/data-analysis/device-activation', name: '团队设备激活数据', icon: Smartphone },
      { path: '/data-analysis/device-achievement', name: '团队设备达标数据', icon: ClipboardCheck },
      { path: '/data-analysis/deposit-cashback', name: '商户设备押金返现数据', icon: CircleDollarSign },
      { path: '/data-analysis/monthly-activation', name: '每月商户激活达标信息表', icon: CalendarCheck2 },
      { path: '/data-analysis/merchant-transaction-stats', name: '商户交易统计表', icon: TrendingUp },
      { path: '/data-analysis/aggregate-salesman-reward', name: '聚合业务员奖励统计', icon: Award },
      { path: '/data-analysis/cashback-stats', name: '商户达标返现统计表', icon: BadgeDollarSign },
    ]
  },
  { 
    path: '/ops', 
    name: '运维管理', 
    icon: Wrench,
    children: [
      {
        path: '/ops/deposit',
        name: '押金收款配置',
        icon: Wallet,
        children: [
          { path: '/ops/deposit/mode', name: '全局模式设置', icon: Settings },
          { path: '/ops/deposit/channel', name: '押金通道配置', icon: Landmark },
          { path: '/ops/deposit/merchant', name: '间连商户管理', icon: Store },
          { path: '/ops/deposit/unified', name: '统一商户配置', icon: Settings },
        ]
      },
      { path: '/ops/product-archive', name: '产品档案', icon: Boxes },
      { path: '/ops/product-audit', name: '产品档案审核', icon: ClipboardCheck },
      { path: '/ops/speaker-broadcast', name: '音箱播报配置', icon: Volume2 },
      { 
        path: '/qr-code', 
        name: '聚合码管理', 
        icon: QrCode,
        children: [
          { path: '/qr-code/provider-auth', name: '服务商认证二维码', icon: ScanLine },
          { path: '/qr-code/batch-empty-code', name: '批量生成空码', icon: Plus },
          { path: '/qr-code/batch-export', name: '批量导出二维码', icon: Download },
          { path: '/qr-code/merchant-qr', name: '生成商户二维码', icon: QrCode },
        ]
      },
      {
        path: '/ops/training',
        name: '市场培训',
        icon: BookOpen,
        children: [
          { path: '/school', name: '商学院', icon: GraduationCap },
          { path: '/credit-school', name: '信用学院', icon: GraduationCap },
        ]
      }
    ]
  },
  { 
    path: '/app-device', 
    name: '智慧经营管理', 
    icon: MonitorSmartphone,
    children: [
      { path: '/app-device/list', name: '商品列表', icon: Package },
      { path: '/app-device/software-market', name: '软件市场', icon: Store },
      { path: '/app-device/rewards', name: '智慧经营团队收益表', icon: Award },
      { path: '/app-device/records', name: '智慧经营商品订单', icon: UserCheck },
    ]
  },
  {
    path: '/inventory',
    name: '库存管理',
    icon: Boxes,
    children: [
      { path: '/inventory/software', name: '软件列表', icon: Box },
      { path: '/inventory/hardware', name: '硬件列表', icon: Package },
      { path: '/inventory/devices', name: '设备列表', icon: MonitorSmartphone },
      { path: '/inventory/device-transfer-records', name: '设备划拨记录', icon: ArrowRightLeft },
      { path: '/inventory/software-transfer-records', name: '软件划拨记录', icon: ArrowRightLeft },
      { path: '/inventory/hardware-transfer-records', name: '硬件划拨记录', icon: ArrowRightLeft },
      { path: '/inventory/device-bind-records', name: '设备绑定与解绑记录', icon: QrCode },
      { path: '/inventory/hardware-bind-records', name: '硬件绑定与解绑记录', icon: QrCode },
      { path: '/inventory/device-deposit-records', name: '支付设备押金记录表', icon: Receipt },
      { path: '/inventory/inbound-audit', name: '入库审核', icon: ClipboardCheck },
    ]
  },
  {
    path: '/business-service',
    name: '经营服务',
    icon: Store,
    children: [
      { path: '/business-service/amap-store', name: '高德扫街榜报名管理', icon: Store },
      { path: '/business-service/taobao-flowcoin', name: '淘宝闪购流量币报名管理', icon: CircleDollarSign },
    ]
  },
  { 
    path: '/value-added', 
    name: '增值服务', 
    icon: Sparkles,
    children: [
      { path: '/value-added/products', name: '产品配置', icon: Package },
      { path: '/value-added/applications', name: '用户申请信息', icon: FileText },
      { path: '/value-added/agent-applications', name: '代运营申请信息', icon: FileText },
      { path: '/value-added/ads', name: '广告管理', icon: Megaphone },
      { path: '/value-added/zy-loan-intent', name: '中原收单贷客户意向表', icon: Landmark },
    ]
  },
  { 
    path: '/finance', 
    name: '财务管理', 
    icon: Wallet,
    children: [
      { path: '/finance/refund-service', name: '押金退款审核', icon: Receipt },
      { path: '/finance/refund-app', name: '智慧经营退款', icon: AppWindow },
      { path: '/finance/product-invoice', name: '商品发票管理', icon: FileText },
      { path: '/finance/aggregate-reward', name: '聚合业务奖励发放', icon: CircleDollarSign },
      { path: '/finance/aggregate-withdraw-audit', name: '聚合商户提现审核表', icon: CreditCard },
      { path: '/finance/team-advance', name: '团队垫付', icon: HandCoins },
    ]
  },
  { path: '/channel', name: '通道管理', icon: Network },
  { 
    path: '/risk', 
    name: '风控管理', 
    icon: ShieldAlert,
    children: [
      { path: '/risk/guyue-merchants', name: '谷雨计划风控商户表', icon: ShieldAlert },
      { path: '/risk/guyue-records', name: '谷雨计划风控记录表', icon: History },
      { path: '/risk/fence', name: '电子围栏配置', icon: QrCode },
      { path: '/risk/interception', name: '交易拦截记录', icon: ShieldAlert },
      { path: '/risk/anomaly', name: '地址异常记录', icon: ShieldAlert },
      { path: '/risk/device', name: '设备拦截记录', icon: MonitorSmartphone },
    ]
  },
  { 
    path: '/content-delivery', 
    name: '内容投放管理', 
    icon: ImageIcon,
    children: [
      { path: '/content-delivery/banner', name: 'banner管理', icon: ImageIcon },
    ]
  },
  { 
    path: '/system', 
    name: '系统管理', 
    icon: Settings,
    children: [
      { path: '/system/menu', name: '菜单管理', icon: Menu },
      { path: '/system/role', name: '角色配置', icon: ShieldCheck },
      { path: '/system/user', name: '用户管理', icon: Users },
      { path: '/system/deposit-refund-setting', name: '押金退款设置', icon: Wallet },
    ]
  },
];

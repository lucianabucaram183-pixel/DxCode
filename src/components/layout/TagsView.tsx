import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTagsStore } from '../../store/useTagsStore';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { menuItems, MenuItem } from '../../constants/menu';
import { isRedirectPath } from '../../constants/routeRedirects';

// Map paths to names fallback map
const routeNames: Record<string, string> = {
  '/': '首页',
  '/product': '产品管理',
  '/order': '订单管理',
  '/bank-activity/merchants': '活动商户',
  '/bank-activity/guyue-merchants': '谷雨计划活动报名商户',
  '/bank-activity/policies': '银行政策',
  '/bank-activity/tags': '活动标签',
  '/bank-activity/subsidies': '商户补贴',
  '/bank-activity/quota-changes': '额度包变更记录',
  '/transaction/data-monitor': '谷雨计划数据监控',
  '/transaction/gtgy-details': '国通-GY交易明细表',
  '/merchant/list': '商户列表',
  '/merchant/xingye-anomaly': '兴业异常商户表',
  '/merchant/operation-log': '商户资料变更记录',
  '/merchant/initial-review': '商户预检',
  '/audit/merchant-precheck': '商户预检',
  '/merchant/review-records': '审核记录',
  '/merchant/clear-records': '清除商户表',
  '/merchant/info-change-review': '商户资料变更审核',
  '/audit/batch-review-records': '批量审核表',
  '/report': '报表统计',
  '/channel': '通道管理',
  '/qr-code/provider-auth': '服务商认证二维码',
  '/qr-code/batch-empty-code': '批量生成空码',
  '/qr-code/batch-export': '批量导出二维码',
  '/qr-code/merchant-qr': '生成商户二维码',
  '/risk': '风控管理',
  '/risk/guyue-merchants': '谷雨计划风控商户表',
  '/risk/guyue-records': '谷雨计划风控记录表',
  '/risk/fence': '电子围栏配置',
  '/risk/interception': '交易拦截记录',
  '/risk/anomaly': '地址异常记录',
  '/risk/device': '设备拦截记录',
  '/team': '团队管理',
  '/finance': '财务管理',
  '/finance/aggregate-reward': '聚合业务奖励发放',
  '/school': '商学院',
  '/business-service/amap-store': '高德扫街榜报名管理',
  '/business-service/taobao-flowcoin': '淘宝闪购流量币报名管理',
  '/value-added/products': '产品配置',
  '/value-added/products/add': '添加产品',
  '/value-added/applications': '用户申请信息',
  '/value-added/agent-applications': '代运营申请信息',
  '/value-added/ads': '广告管理',
  '/value-added/amap-store': '高德扫街榜报名管理',
  '/value-added/taobao-flowcoin': '淘宝闪购流量币报名管理',
  '/value-added/zy-loan-intent': '中原收单贷客户意向表',
  '/content-delivery/banner': 'banner管理',
  '/app-manage/banner': 'Banner管理',
  '/app-manage/school': '商学院管理',
  '/system/menu': '菜单管理',
  '/system/role': '角色配置',
  '/system/user': '用户管理',
  '/ops/deposit/mode': '全局模式设置',
  '/ops/deposit/channel': '押金通道准入',
  '/ops/deposit/merchant': '间连商户管理',
  '/ops/deposit/unified': '统一商户配置',
  '/ops/deposit/polling': '轮询规则配置',
  '/ops/deposit/order': '押金订单管理',
  '/data-analysis/network-entry': '入网统计表',
  '/data-analysis/locked-customer': '锁客数据统计表',
  '/data-analysis/device-activation': '团队设备激活数据',
  '/data-analysis/device-achievement': '团队设备达标数据',
  '/data-analysis/deposit-cashback': '商户设备押金返现数据',
  '/data-analysis/monthly-activation': '每月商户激活达标信息表',
  '/data-analysis/merchant-transaction-stats': '商户交易统计表',
  '/data-analysis/aggregate-salesman-reward': '聚合业务员奖励统计',
  '/data-analysis/cashback-stats': '商户达标返现统计表',
  '/app-device/list': '商品列表',
  '/app-device/software-market': '软件市场',
  '/app-device/rewards': '业务员奖励统计表',
  '/app-device/records': '智慧经营商品订单',
  '/app-device/config': '全局配置',
  '/ops/product-archive': '产品档案',
  '/ops/product-audit': '产品档案审核',
  '/finance/refund-service': '押金退款审核',
  '/finance/refund-app': '智慧经营退款',
  '/finance/product-invoice': '商品发票管理',
  '/finance/aggregate-withdraw-audit': '聚合商户提现审核表',
  '/finance/team-advance': '团队垫付',
  '/inventory/software': '软件列表',
  '/inventory/hardware': '硬件列表',
  '/inventory/devices': '设备列表',
  '/inventory/device-transfer-records': '设备划拨记录',
  '/inventory/software-transfer-records': '软件划拨记录',
  '/inventory/hardware-transfer-records': '硬件划拨记录',
  '/inventory/device-bind-records': '设备绑定与解绑记录',
  '/inventory/hardware-bind-records': '硬件绑定与解绑记录',
  '/inventory/device-deposit-records': '支付设备押金记录表',
  '/inventory/inbound-audit': '入库审核',
};

function resolveMenuName(path: string): string {
  function findName(items: MenuItem[]): string | null {
    for (const item of items) {
      // 优先匹配子级（如 /team 同时挂在父级「组织架构管理」与子级「团队管理」上）
      if (item.children) {
        const found = findName(item.children);
        if (found) return found;
      }
      if (item.path === path) return item.name;
    }
    return null;
  }

  const nameFromMenu = findName(menuItems);
  if (nameFromMenu) return nameFromMenu;
  return routeNames[path] || '未知页面';
}

export default function TagsView() {
  const location = useLocation();
  const navigate = useNavigate();
  const { visitedViews, addVisitedView, delVisitedView } = useTagsStore();

  useEffect(() => {
    // 跳过容器/重定向路由，避免标签栏出现无法打开的中间父级页签
    if (isRedirectPath(location.pathname)) {
      return;
    }

    // Determine the name of the current route
    let name = resolveMenuName(location.pathname);
    
    // Handle dynamic routes like edit product
    if (location.pathname.startsWith('/value-added/products/edit/')) {
      name = '编辑产品';
    } else if (location.pathname.startsWith('/bank-activity/policies/detail/')) {
      name = '政策详情';
    } else if (location.pathname.startsWith('/bank-activity/policies/edit/')) {
      name = location.pathname.endsWith('/new') ? '新增银行政策' : '编辑银行政策';
    } else if (location.pathname.includes('/merchant-precheck/review/') || location.pathname.includes('/initial-review/review/')) {
      name = '预检详情';
    }

    addVisitedView({ path: location.pathname, name });
  }, [location.pathname, addVisitedView]);

  const handleClose = (e: React.MouseEvent, path: string) => {
    e.stopPropagation();
    
    // Don't close if it's the only tab
    if (visitedViews.length === 1) return;

    delVisitedView(path);

    // If closing the active tab, navigate to the last available tab
    if (location.pathname === path) {
      const remainingViews = visitedViews.filter(v => v.path !== path);
      const lastView = remainingViews[remainingViews.length - 1];
      if (lastView) {
        navigate(lastView.path);
      } else {
        navigate('/');
      }
    }
  };

  return (
    <div className="bg-white border-b border-gray-200 px-4 py-1.5 flex items-center space-x-2 overflow-x-auto custom-scrollbar-light shadow-sm z-10">
      {visitedViews.map((tag) => {
        const isActive = location.pathname === tag.path;
        return (
          <div
            key={tag.path}
            onClick={() => navigate(tag.path)}
            className={cn(
              "group flex items-center px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer border transition-all whitespace-nowrap",
              isActive 
                ? "bg-primary-50 border-primary-200 text-primary-700 dark:bg-primary-950/40 dark:border-primary-800 dark:text-primary-300" 
                : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-805 dark:hover:text-zinc-200"
            )}
          >
            {isActive && <span className="w-1.5 h-1.5 rounded-full bg-primary-500 mr-2" />}
            {tag.name}
            {visitedViews.length > 1 && (
              <X
                size={14}
                className={cn(
                  "ml-1.5 rounded-full p-0.5 transition-colors",
                  isActive 
                    ? "text-primary-400 hover:bg-primary-200 hover:text-primary-700" 
                    : "text-gray-400 hover:bg-gray-200 hover:text-gray-700"
                )}
                onClick={(e) => handleClose(e, tag.path)}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

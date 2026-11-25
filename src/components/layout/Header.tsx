import React, { useState } from 'react';
import { useLayoutStore } from '../../store/useLayoutStore';
import { useAuthStore } from '../../store/useAuthStore';
import { Menu, Bell, LogOut, User, Megaphone, Sun, Moon, Palette, Check, ChevronRight, Users } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { menuItems, MenuItem } from '../../constants/menu';
import { DEMO_ACCOUNTS } from '../../constants/demoAccounts';

const COLOR_OPTIONS = [
  { id: 'blue', name: '经典蓝', bgClass: 'bg-blue-500' },
  { id: 'emerald', name: '翡翠绿', bgClass: 'bg-emerald-500' },
  { id: 'purple', name: '皇家紫', bgClass: 'bg-purple-500' },
  { id: 'amber', name: '温暖琥珀', bgClass: 'bg-amber-500' },
  { id: 'rose', name: '玫瑰粉', bgClass: 'bg-rose-500' }
] as const;

function getBreadcrumbPath(currentPath: string, searchStr = ''): { name: string; path?: string }[] {
  if (currentPath === '/' || currentPath === '') {
    return [{ name: '首页', path: '/' }];
  }

  function search(items: MenuItem[], targetPath: string, ancestors: MenuItem[]): MenuItem[] | null {
    for (const item of items) {
      // 优先匹配子级（如 /team 同时挂在父级「组织架构管理」与子级「团队管理」上）
      if (item.children) {
        const found = search(item.children, targetPath, [...ancestors, item]);
        if (found) return found;
      }
      if (item.path === targetPath) {
        return [...ancestors, item];
      }
    }
    return null;
  }

  const foundNodes = search(menuItems, currentPath, []);
  if (foundNodes && foundNodes.length > 0) {
    // 去除与目标路径相同的祖先节点，避免面包屑重复展示
    const crumbs = foundNodes.filter((n, idx) => idx === foundNodes.length - 1 || n.path !== currentPath);
    return [{ name: '首页', path: '/' }, ...crumbs.map((n) => ({ name: n.name, path: n.path }))];
  }

  // Direct Fallbacks for App Device Center / Smart Operations
  if (currentPath.includes('/app-device/list')) {
    return [{ name: '首页', path: '/' }, { name: '智慧经营管理' }, { name: '商品列表' }];
  }
  if (currentPath.includes('/app-device/rewards')) {
    return [{ name: '首页', path: '/' }, { name: '智慧经营管理' }, { name: '业务员奖励统计表' }];
  }
  if (currentPath.includes('/app-device/records')) {
    return [{ name: '首页', path: '/' }, { name: '智慧经营管理' }, { name: '智慧经营商品订单' }];
  }
  if (currentPath.includes('/app-device/config')) {
    return [{ name: '首页', path: '/' }, { name: '智慧经营管理' }, { name: '全局配置' }];
  }

  // ─── 银行活动管理详情/编辑子路由面包屑 ───
  if (currentPath.startsWith('/bank-activity/policies/detail/')) {
    return [
      { name: '首页', path: '/' },
      { name: '银行活动管理', path: '/bank-activity/policies' },
      { name: '银行政策', path: '/bank-activity/policies' },
      { name: '政策详情' },
    ];
  }
  if (currentPath.startsWith('/bank-activity/policies/edit/')) {
    const isNew = currentPath.endsWith('/new');
    return [
      { name: '首页', path: '/' },
      { name: '银行活动管理', path: '/bank-activity/policies' },
      { name: '银行政策', path: '/bank-activity/policies' },
      { name: isNew ? '新增银行政策' : '编辑银行政策' },
    ];
  }

  // ─── 政策配置新增/查看/审核子路由面包屑 ───
  if (currentPath.startsWith('/policy-config/edit/')) {
    const isPromotion = currentPath.endsWith('/promotion');
    const mode = new URLSearchParams(searchStr).get('mode');
    const sectionPath = isPromotion ? '/policy-config/promotion' : '/policy-config/fixed';
    return [
      { name: '首页', path: '/' },
      { name: '政策配置', path: sectionPath },
      { name: isPromotion ? '促销政策' : '固定政策', path: sectionPath },
      { name: mode === 'audit' ? '政策审核' : mode === 'view' ? '政策详情' : '新增政策' },
    ];
  }

  // ─── 商户预检详情（预检详情）子路由面包屑 ───
  if (currentPath.includes('/merchant-precheck/review/') || currentPath.includes('/initial-review/review/')) {
    return [
      { name: '首页', path: '/' },
      { name: '审核管理', path: '/audit/merchant-precheck' },
      { name: '商户预检', path: '/audit/merchant-precheck' },
      { name: '预检详情' },
    ];
  }

  return [{ name: '首页', path: '/' }, { name: '当前页面' }];
}

export default function Header() {
  const toggleSidebar = useLayoutStore((state) => state.toggleSidebar);
  const { themeMode, toggleThemeMode, primaryColor, setPrimaryColor } = useLayoutStore();
  const { user, logout, switchUser } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);

  const breadcrumbs = getBreadcrumbPath(location.pathname, location.search);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  /**
   * 切换账号（不刷新页面）：
   * 仅替换登录身份，已提交/已审核的业务数据全部保留在内存与本地存储中，
   * 可直接在同一页面继续查看与审核。
   */
  const handleSwitchAccount = (account: (typeof DEMO_ACCOUNTS)[number]) => {
    switchUser({
      username: account.account,
      role: account.role,
      ...(account.orgId ? { orgId: account.orgId, orgName: account.orgName, orgLevel: account.orgLevel } : {}),
    });
    setShowAccountSwitcher(false);
  };

  return (
    <header className="h-16 bg-white dark:bg-[#121212] border-b border-gray-200 dark:border-zinc-800 flex items-center justify-between px-4 z-50 sticky top-0 transition-colors">
      <div className="flex items-center space-x-3">
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-md text-gray-500 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800/50 focus:outline-none transition-colors"
        >
          <Menu size={20} />
        </button>

        {/* ─── Explicit MD3 Breadcrumb Navigation Pathway ─── */}
        <div className="hidden sm:flex items-center text-xs font-medium text-slate-500 dark:text-zinc-400">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={idx}>
                {idx > 0 && <ChevronRight size={14} className="mx-1.5 text-slate-400 dark:text-zinc-600 shrink-0" />}
                <span
                  onClick={() => crumb.path && navigate(crumb.path)}
                  className={`transition-colors ${
                    isLast
                      ? 'text-primary-600 dark:text-primary-400 font-bold'
                      : crumb.path
                      ? 'hover:text-primary-500 cursor-pointer'
                      : 'text-slate-600 dark:text-zinc-400'
                  }`}
                >
                  {crumb.name}
                </span>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      <div className="flex items-center space-x-4 lg:space-x-6">
        {/* Alerts & Notifications */}
        <div className="hidden lg:flex items-center space-x-4 mr-2">
          <div className="flex items-center space-x-2 px-3 py-1.5 bg-gray-50 dark:bg-zinc-800/30 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-zinc-800/50 transition-colors">
            <Megaphone size={14} className="text-primary-500" />
            <div className="text-[10px] leading-tight text-left">
              <p className="font-bold text-gray-700 dark:text-zinc-300">系统公告</p>
              <p className="text-gray-400 dark:text-zinc-500">关于5月结算周期调整...</p>
            </div>
          </div>
          <div className="flex items-center space-x-2 px-3 py-1.5 bg-orange-50 dark:bg-orange-950/20 rounded-lg cursor-pointer hover:bg-orange-100 dark:hover:bg-orange-950/30 transition-colors">
            <Bell size={14} className="text-orange-500" />
            <div className="text-[10px] leading-tight text-left">
              <p className="font-bold text-gray-950 dark:text-orange-200">业务通知</p>
              <p className="text-orange-600 dark:text-orange-405 font-bold">3 条新通知</p>
            </div>
          </div>
        </div>

        {/* Theme mode and dynamic color picker */}
        <div className="flex items-center gap-1 sm:gap-1.5 bg-slate-100/50 dark:bg-zinc-800/40 p-1 rounded-full border border-slate-200/40 dark:border-zinc-700/30">
          <button
            onClick={toggleThemeMode}
            className="p-1.5 rounded-full text-gray-500 dark:text-zinc-400 hover:bg-white dark:hover:bg-zinc-800 hover:shadow-sm transition-all focus:outline-none"
            title={themeMode === 'light' ? '切换至深色模式' : '切换至浅色模式'}
          >
            {themeMode === 'light' ? <Moon size={18} /> : <Sun size={18} className="text-amber-500 animate-[spin_8s_linear_infinite]" />}
          </button>

          <div className="relative">
            <button
              onClick={() => setShowColorPicker(!showColorPicker)}
              className="p-1.5 rounded-full text-gray-500 dark:text-zinc-400 hover:bg-white dark:hover:bg-zinc-800 hover:shadow-sm transition-all flex items-center justify-center focus:outline-none gap-1"
              title="切换系统主题色"
            >
              <Palette size={18} />
              <span className="w-2 h-2 rounded-full bg-primary-500 ring-1 ring-offset-1 ring-primary-500/25 dark:ring-offset-zinc-800" />
            </button>

            {showColorPicker && (
              <>
                <div 
                  className="fixed inset-0 z-40 bg-transparent" 
                  onClick={() => setShowColorPicker(false)}
                />
                <div className="absolute right-0 mt-3 w-48 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl shadow-xl p-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <p className="text-[11px] font-bold text-gray-400 dark:text-zinc-500 mb-2 pl-1.5 uppercase tracking-wide">
                    选择系统主题色
                  </p>
                  <div className="space-y-0.5">
                    {COLOR_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => {
                          setPrimaryColor(opt.id);
                          setShowColorPicker(false);
                        }}
                        className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg transition-colors hover:bg-gray-50 dark:hover:bg-zinc-800 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span className={`w-3 h-3 rounded-full ${opt.bgClass} shadow-sm`} />
                          <span className="text-xs font-semibold text-gray-700 dark:text-zinc-300">{opt.name}</span>
                        </div>
                        {primaryColor === opt.id && (
                          <Check size={12} className="text-primary-500 stroke-[3]" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <button className="p-2 rounded-full text-gray-500 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 relative transition-colors">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-zinc-900" />
        </button>
        
        <div className="flex items-center space-x-2 pl-4 border-l border-gray-200 dark:border-zinc-800">
          <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-950/40 flex items-center justify-center text-primary-500 dark:text-primary-400">
            <User size={16} />
          </div>
          <span className="text-sm font-medium text-gray-700 dark:text-zinc-300 hidden sm:block">
            {user?.username || '管理员'}
          </span>

          {/* ─── 切换账号（不刷新页面，保留已提交的数据）─── */}
          <div className="relative">
            <button
              onClick={() => setShowAccountSwitcher(!showAccountSwitcher)}
              className="flex items-center space-x-1 p-2 rounded-md text-gray-500 dark:text-zinc-400 hover:bg-primary-50 dark:hover:bg-primary-950/30 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
              title="切换账号（不刷新页面，已提交的数据保留）"
            >
              <Users size={16} />
              <span className="text-xs font-medium hidden lg:block">切换账号</span>
            </button>

            {showAccountSwitcher && (
              <>
                <div className="fixed inset-0 z-40 bg-transparent" onClick={() => setShowAccountSwitcher(false)} />
                <div className="absolute right-0 mt-3 w-72 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-xl p-2.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <p className="text-[11px] font-bold text-gray-400 dark:text-zinc-500 px-2 py-1.5 uppercase tracking-wide">
                    切换账号（无需刷新，数据保留）
                  </p>
                  <div className="space-y-0.5">
                    {DEMO_ACCOUNTS.map((acc) => {
                      const isCurrent = (user?.username || '').toLowerCase() === acc.account.toLowerCase();
                      return (
                        <button
                          key={acc.account}
                          onClick={() => handleSwitchAccount(acc)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl transition-colors text-left ${
                            isCurrent
                              ? 'bg-primary-50 dark:bg-primary-950/30'
                              : 'hover:bg-gray-50 dark:hover:bg-zinc-800'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-gray-700 dark:text-zinc-200 truncate">
                              {acc.account}
                              <span className="ml-2 font-medium text-gray-400 dark:text-zinc-500">{acc.role}</span>
                            </p>
                            <p className="text-[11px] text-gray-400 dark:text-zinc-500 truncate mt-0.5">{acc.desc}</p>
                          </div>
                          {isCurrent && <Check size={13} className="text-primary-500 stroke-[3] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center space-x-1 p-2 rounded-md text-gray-500 dark:text-zinc-400 hover:bg-red-50 dark:hover:bg-red-950/20 hover:text-red-600 dark:hover:text-red-400 transition-colors ml-2"
          title="退出登录"
        >
          <LogOut size={18} />
          <span className="text-sm font-medium hidden sm:block">退出</span>
        </button>
      </div>
    </header>
  );
}

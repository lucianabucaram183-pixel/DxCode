import React from 'react';
import { useMenuStore } from '../../store/useMenuStore';
import { MenuItem } from '../../constants/menu';
import {
  Eye,
  EyeOff,
  ChevronRight,
  ChevronDown,
  MousePointerClick,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Menu as MenuIcon,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { cn } from '../../lib/utils';

const BUTTON_PERMISSIONS_MAP: Record<string, { path: string; name: string }[]> = {
  '/ops/product-archive': [
    { path: 'btn:product-archive:add', name: '按钮-新增产品' },
    { path: 'btn:product-archive:download', name: '按钮-下载数据' },
  ],
  '/ops/product-audit': [
    { path: 'btn:product-audit:download', name: '按钮-下载记录' },
  ],
  '/finance/refund-service': [
    { path: 'btn:finance:service-refund:download', name: '按钮-导出流水明细' },
  ],
  '/finance/refund-app': [
    { path: 'btn:finance:app-refund:download', name: '按钮-导出流水明细' },
  ],
};

export default function MenuManagement() {
  const {
    isVisible,
    toggleVisibility,
    moveMenuUp,
    moveMenuDown,
    getOrderedMenuItems,
    resetMenuOrder,
  } = useMenuStore();

  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (text: string) => {
    setToastMsg(text);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const orderedMenuItems = getOrderedMenuItems();

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 animate-in fade-in slide-in-from-top-4 duration-200">
          <div className="flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200">
            <CheckCircle size={16} />
            {toastMsg}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="p-2 bg-primary-500/10 text-primary-500 rounded-xl">
              <MenuIcon size={22} />
            </div>
            菜单与按钮权限管理
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 pl-11">
            配置侧边栏菜单显隐、按钮权限许可，支持在【同一上级菜单范围内】灵活调整同级菜单顺序
          </p>
        </div>

        <button
          onClick={() => {
            resetMenuOrder();
            showToast('已重置恢复系统默认菜单排序！');
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
        >
          <RotateCcw size={14} />
          重置默认排序
        </button>
      </div>

      {/* Table Container */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3.5 whitespace-nowrap">菜单 / 按钮名称</th>
                <th className="p-3.5 font-mono whitespace-nowrap">路由 / 权限标识</th>
                <th className="p-3.5 whitespace-nowrap">类型</th>
                <th className="p-3.5 text-center whitespace-nowrap">同级顺序调整（限同上级域内）</th>
                <th className="p-3.5 text-center whitespace-nowrap">显示/开启状态</th>
                <th className="p-3.5 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {orderedMenuItems.map((item, index) => (
                <MenuRow
                  key={item.path}
                  item={item}
                  isVisible={isVisible}
                  toggleVisibility={toggleVisibility}
                  moveMenuUp={moveMenuUp}
                  moveMenuDown={moveMenuDown}
                  depth={0}
                  indexInSiblings={index}
                  totalSiblings={orderedMenuItems.length}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rule Notice Banner */}
      <div className="bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/50 p-4 rounded-2xl text-xs text-blue-800 dark:text-blue-200 flex items-start gap-2.5">
        <AlertCircle size={16} className="text-blue-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">菜单顺序调整与显隐规则说明：</p>
          <p>1. <b>同级顺序调整</b>：点击 【上移】 或 【下移】 按钮微调菜单顺序。**调整严格限制在同级及同一个上级菜单范围内**，不可跨菜单越层级调整。</p>
          <p>2. <b>显隐联动机制</b>：隐藏一级菜单会自动隐去其下所有二级子菜单；关闭按钮权限会导致前端页面对应按钮控制隐藏或禁用。</p>
        </div>
      </div>
    </div>
  );
}

interface MenuRowProps {
  item: MenuItem;
  isVisible: (path: string) => boolean;
  toggleVisibility: (path: string, children?: string[]) => void;
  moveMenuUp: (path: string, parentPath?: string) => void;
  moveMenuDown: (path: string, parentPath?: string) => void;
  depth?: number;
  parentPath?: string;
  parentName?: string;
  parentVisible?: boolean;
  indexInSiblings: number;
  totalSiblings: number;
}

const MenuRow: React.FC<MenuRowProps> = ({
  item,
  isVisible,
  toggleVisibility,
  moveMenuUp,
  moveMenuDown,
  depth = 0,
  parentPath,
  parentName,
  parentVisible = true,
  indexInSiblings,
  totalSiblings,
}) => {
  const [isExpanded, setIsExpanded] = React.useState(true);
  const visible = isVisible(item.path);
  const Icon = item.icon;
  const hasChildren = (item.children && item.children.length > 0) || !!BUTTON_PERMISSIONS_MAP[item.path];
  const effectivelyVisible = parentVisible && visible;

  const handleToggle = () => {
    if (item.path === '/system/menu' || item.path === '/system') {
      return;
    }
    toggleVisibility(item.path);
  };

  const buttonItems = BUTTON_PERMISSIONS_MAP[item.path] || [];
  const isFirst = indexInSiblings === 0;
  const isLast = indexInSiblings === totalSiblings - 1;

  return (
    <>
      <tr className={`${depth > 0 ? 'bg-slate-50/40 dark:bg-zinc-800/20' : ''} hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors`}>
        {/* 名称 */}
        <td className="p-3.5 whitespace-nowrap">
          <div className="flex items-center" style={{ marginLeft: `${depth * 24}px` }}>
            {hasChildren ? (
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="mr-2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-200/60 dark:hover:bg-zinc-700 rounded-md transition-colors cursor-pointer"
              >
                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
            ) : (
              <span className="w-6 mr-2 inline-block"></span>
            )}
            <Icon size={16} className="text-slate-400 mr-2 shrink-0" />
            <span className={`font-semibold ${effectivelyVisible ? 'text-slate-900 dark:text-white' : 'text-slate-400 italic'}`}>
              {item.name}
            </span>
          </div>
        </td>

        {/* 路由 */}
        <td className="p-3.5 whitespace-nowrap font-mono text-slate-500 dark:text-zinc-400">{item.path}</td>

        {/* 类型 */}
        <td className="p-3.5 whitespace-nowrap">
          <span
            className={`px-2.5 py-0.5 text-xs rounded-full font-bold border ${
              depth === 0
                ? 'bg-blue-500/10 text-blue-600 border-blue-500/20 dark:bg-blue-950/50 dark:text-blue-300'
                : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-700'
            }`}
          >
            {depth === 0 ? '一级菜单' : '二级菜单'}
          </span>
        </td>

        {/* 同级顺序调整 (限同上级域内) */}
        <td className="p-3.5 whitespace-nowrap text-center">
          <div className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-zinc-800/80 px-2 py-1 rounded-xl border border-slate-200/80 dark:border-zinc-700/80">
            <span className="font-mono text-[11px] font-bold text-slate-400 dark:text-zinc-500 px-1">
              #{indexInSiblings + 1}
            </span>

            <button
              type="button"
              onClick={() => moveMenuUp(item.path, parentPath)}
              disabled={isFirst}
              title={isFirst ? '已是当前同级首项' : '在同级域内上移'}
              className="p-1 rounded-lg bg-white dark:bg-zinc-700 text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-zinc-600 hover:bg-slate-100 dark:hover:bg-zinc-600 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-2xs"
            >
              <ArrowUp size={13} />
            </button>

            <button
              type="button"
              onClick={() => moveMenuDown(item.path, parentPath)}
              disabled={isLast}
              title={isLast ? '已是当前同级末项' : '在同级域内下移'}
              className="p-1 rounded-lg bg-white dark:bg-zinc-700 text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-zinc-600 hover:bg-slate-100 dark:hover:bg-zinc-600 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-2xs"
            >
              <ArrowDown size={13} />
            </button>

            <span className="text-[10px] text-slate-400 dark:text-zinc-500 pl-1 font-medium hidden lg:inline">
              {depth === 0 ? '[顶级域]' : `[${parentName || '同级'}域]`}
            </span>
          </div>
        </td>

        {/* 显隐状态 */}
        <td className="p-3.5 whitespace-nowrap text-center">
          <div className="flex justify-center">
            {effectivelyVisible ? (
              <span className="flex items-center gap-1 text-emerald-600 font-bold">
                <Eye size={14} /> 显示中
              </span>
            ) : (
              <span className="flex items-center gap-1 text-rose-500 font-semibold">
                <EyeOff size={14} /> 已隐藏
              </span>
            )}
          </div>
        </td>

        {/* 操作 */}
        <td className="p-3.5 whitespace-nowrap text-right font-medium">
          <button
            onClick={handleToggle}
            disabled={item.path === '/system/menu' || item.path === '/system'}
            className={cn(
              'px-3 py-1 rounded-lg font-semibold border transition-colors cursor-pointer',
              visible
                ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:border-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-800',
              (item.path === '/system/menu' || item.path === '/system') &&
                'opacity-50 cursor-not-allowed grayscale'
            )}
          >
            {visible ? '隐藏' : '显示'}
          </button>
        </td>
      </tr>

      {/* Render children recursively */}
      {item.children &&
        isExpanded &&
        item.children.map((child, cIdx) => (
          <MenuRow
            key={child.path}
            item={child}
            isVisible={isVisible}
            toggleVisibility={toggleVisibility}
            moveMenuUp={moveMenuUp}
            moveMenuDown={moveMenuDown}
            depth={depth + 1}
            parentPath={item.path}
            parentName={item.name}
            parentVisible={effectivelyVisible}
            indexInSiblings={cIdx}
            totalSiblings={item.children!.length}
          />
        ))}

      {/* Render button permissions */}
      {buttonItems.length > 0 &&
        isExpanded &&
        buttonItems.map((btn) => {
          const btnVisible = isVisible(btn.path);
          const effBtnVisible = effectivelyVisible && btnVisible;
          return (
            <tr key={btn.path} className="bg-purple-50/20 dark:bg-purple-950/10 hover:bg-purple-50/40 transition-colors">
              <td className="p-3.5 whitespace-nowrap">
                <div className="flex items-center" style={{ marginLeft: `${(depth + 1) * 24}px` }}>
                  <span className="w-6 mr-2 inline-block"></span>
                  <MousePointerClick size={15} className="text-purple-500 mr-2 shrink-0" />
                  <span className={`text-xs font-semibold ${effBtnVisible ? 'text-purple-950 dark:text-purple-300 font-bold' : 'text-slate-400 italic'}`}>
                    {btn.name}
                  </span>
                </div>
              </td>
              <td className="p-3.5 whitespace-nowrap text-xs text-purple-700 dark:text-purple-400 font-mono">
                {btn.path}
              </td>
              <td className="p-3.5 whitespace-nowrap">
                <span className="px-2 py-0.5 text-[11px] rounded-full bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 font-bold border border-purple-200 dark:border-purple-800">
                  按钮权限
                </span>
              </td>
              <td className="p-3.5 whitespace-nowrap text-center text-slate-400 italic">
                — (绑定页面固化)
              </td>
              <td className="p-3.5 whitespace-nowrap text-center">
                <div className="flex justify-center">
                  {effBtnVisible ? (
                    <span className="flex items-center gap-1 text-emerald-600 font-bold">
                      <Eye size={14} /> 已开启
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-rose-500 font-semibold">
                      <EyeOff size={14} /> 已禁用
                    </span>
                  )}
                </div>
              </td>
              <td className="p-3.5 whitespace-nowrap text-right font-medium">
                <button
                  onClick={() => toggleVisibility(btn.path)}
                  className={cn(
                    'px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer',
                    btnVisible
                      ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:border-rose-800'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-800'
                  )}
                >
                  {btnVisible ? '禁用权限' : '开启权限'}
                </button>
              </td>
            </tr>
          );
        })}
    </>
  );
};

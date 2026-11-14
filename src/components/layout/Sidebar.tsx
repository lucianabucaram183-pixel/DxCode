import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useLayoutStore } from '../../store/useLayoutStore';
import { useMenuStore } from '../../store/useMenuStore';
import { usePermission } from '../../hooks/usePermission';
import { menuItems } from '../../constants/menu';
import { cn } from '../../lib/utils';
import {
  ChevronDown,
  ChevronRight,
} from 'lucide-react';

interface MenuItem {
  path: string;
  name: string;
  icon: any;
  children?: MenuItem[];
}

function SidebarItem({ 
  item, 
  isSidebarCollapsed, 
  location, 
  expandedMenus, 
  toggleSubMenu,
  isItemVisible,
}: { 
  item: any; 
  isSidebarCollapsed: boolean; 
  location: any;
  expandedMenus: Record<string, boolean>;
  toggleSubMenu: (path: string) => void;
  isItemVisible: (path: string) => boolean;
  key?: string | number;
}) {
  const Icon = item.icon;
  const hasChildren = item.children && item.children.length > 0;
  const isActiveParent = location.pathname.startsWith(item.path) && item.path !== '/';
  const isExpanded = expandedMenus[item.path] !== undefined ? expandedMenus[item.path] : isActiveParent;

  // 1. 全局隐藏检查（菜单管理中禁用）
  if (!useMenuStore.getState().isVisible(item.path)) {
    return null;
  }

  // 2. 一级根业务模块权限校验：如果当前角色无此模块权限，直接不渲染
  const isRootModule = menuItems.some((m) => m.path === item.path);
  if (isRootModule && !isItemVisible(item.path)) {
    return null;
  }

  if (hasChildren) {
    const visibleChildren = item.children!.filter((child: any) => isItemVisible(child.path));
    
    // 如果子菜单全部无权限或被隐藏，则不渲染该父级菜单
    if (visibleChildren.length === 0) {
      return null;
    }
    
    return (
      <div className="space-y-1">
        <button
          onClick={() => {
            if (isSidebarCollapsed) {
              useLayoutStore.getState().toggleSidebar();
            }
            toggleSubMenu(item.path);
          }}
          className={cn(
            "w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors group cursor-pointer",
            isActiveParent && !isExpanded
              ? "bg-slate-800 text-white"
              : "hover:bg-slate-800 hover:text-white"
          )}
          title={isSidebarCollapsed ? item.name : undefined}
        >
          <div className="flex items-center">
            <Icon size={20} className={cn("flex-shrink-0", isSidebarCollapsed ? "mx-auto" : "mr-3")} />
            {!isSidebarCollapsed && (
              <span className="truncate text-sm font-medium">{item.name}</span>
            )}
          </div>
          {!isSidebarCollapsed && (
            isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />
          )}
        </button>
        
        {!isSidebarCollapsed && isExpanded && (
          <div className="pl-4 space-y-1">
            {visibleChildren.map((child: any) => (
              <SidebarItem 
                key={child.path} 
                item={child} 
                isSidebarCollapsed={isSidebarCollapsed} 
                location={location} 
                expandedMenus={expandedMenus} 
                toggleSubMenu={toggleSubMenu}
                isItemVisible={isItemVisible}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // 单层级菜单项
  if (!isItemVisible(item.path)) {
    return null;
  }

  return (
    <NavLink
      key={item.path}
      to={item.path}
      end
      className={({ isActive }) =>
        cn(
          "flex items-center px-3 py-2.5 rounded-xl transition-colors group cursor-pointer",
          isActive
            ? "bg-primary-500 text-white font-semibold"
            : "hover:bg-slate-800 hover:text-white"
        )
      }
      title={isSidebarCollapsed ? item.name : undefined}
    >
      <Icon size={20} className={cn("flex-shrink-0", isSidebarCollapsed ? "mx-auto" : "mr-3")} />
      {!isSidebarCollapsed && (
        <span className="truncate text-sm font-medium">{item.name}</span>
      )}
    </NavLink>
  );
}

export default function Sidebar() {
  const isSidebarCollapsed = useLayoutStore((state) => state.isSidebarCollapsed);
  const { isVisible, getOrderedMenuItems } = useMenuStore();
  const { hasMenu } = usePermission();
  const location = useLocation();
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({});

  const toggleSubMenu = (path: string) => {
    setExpandedMenus(prev => ({
      ...prev,
      [path]: !prev[path]
    }));
  };

  // 菜单同时满足【菜单管理未被全局隐藏】且【当前登录用户的角色拥有该菜单权限】
  const isItemVisible = (path: string) => {
    return isVisible(path) && hasMenu(path);
  };

  const orderedMenuItems = getOrderedMenuItems();

  return (
    <aside
      className={cn(
        "bg-slate-900 text-slate-300 transition-all duration-300 ease-in-out flex flex-col h-full border-r border-slate-800 select-none",
        isSidebarCollapsed ? "w-16" : "w-64"
      )}
    >
      <div className="h-16 flex items-center justify-center border-b border-slate-800 bg-slate-950">
        <span className={cn("font-bold text-white whitespace-nowrap overflow-hidden transition-all", isSidebarCollapsed ? "text-xs px-2" : "text-lg")}>
          {isSidebarCollapsed ? "多鑫" : "多鑫创联管理系统"}
        </span>
      </div>
      
      <div className="flex-1 overflow-y-auto py-4 custom-scrollbar">
        <nav className="space-y-1 px-2">
          {orderedMenuItems.map((item) => (
            <SidebarItem 
              key={item.path}
              item={item}
              isSidebarCollapsed={isSidebarCollapsed}
              location={location}
              expandedMenus={expandedMenus}
              toggleSubMenu={toggleSubMenu}
              isItemVisible={isItemVisible}
            />
          ))}
        </nav>
      </div>
    </aside>
  );
}

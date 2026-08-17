// ... (existing imports, but add recursive component)

// Refactored Sidebar.tsx

import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useLayoutStore } from '../../store/useLayoutStore';
import { useMenuStore } from '../../store/useMenuStore';
import { cn } from '../../lib/utils';
import { menuItems } from '../../constants/menu';
import {
  ChevronDown,
  ChevronRight,
} from 'lucide-react';

// Assuming I keep the same imports...

// Need to define the menu item interface somewhere?
// Looking at menu.ts format:
// { path: string, name: string, icon: any, children?: ... }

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
  isVisible
}: { 
  item: any; 
  isSidebarCollapsed: boolean; 
  location: any;
  expandedMenus: Record<string, boolean>;
  toggleSubMenu: (path: string) => void;
  isVisible: (path: string) => boolean;
  key?: string | number;
}) {
  const Icon = item.icon;
  const hasChildren = item.children && item.children.length > 0;
  const isExpanded = expandedMenus[item.path];
  const isActiveParent = location.pathname.startsWith(item.path) && item.path !== '/';

  if (hasChildren) {
    const visibleChildren = item.children!.filter((child: any) => isVisible(child.path));
    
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
            "w-full flex items-center justify-between px-3 py-2.5 rounded-md transition-colors group",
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
                isVisible={isVisible}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <NavLink
      key={item.path}
      to={item.path}
      end
      className={({ isActive }) =>
        cn(
          "flex items-center px-3 py-2.5 rounded-md transition-colors group",
          isActive
            ? "bg-primary-500 text-white"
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
  const location = useLocation();
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({});

  const toggleSubMenu = (path: string) => {
    setExpandedMenus(prev => ({
      ...prev,
      [path]: !prev[path]
    }));
  };

  const orderedMenuItems = getOrderedMenuItems();
  const visibleMenuItems = orderedMenuItems.filter(item => isVisible(item.path));

  return (
    <aside
      className={cn(
        "bg-slate-900 text-slate-300 transition-all duration-300 ease-in-out flex flex-col h-full border-r border-slate-800",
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
          {visibleMenuItems.map((item) => (
            <SidebarItem 
              key={item.path}
              item={item}
              isSidebarCollapsed={isSidebarCollapsed}
              location={location}
              expandedMenus={expandedMenus}
              toggleSubMenu={toggleSubMenu}
              isVisible={isVisible}
            />
          ))}
        </nav>
      </div>
    </aside>
  );
}

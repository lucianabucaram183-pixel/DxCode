import React, { useRef, useEffect, useState } from 'react';
import { Navigate, useLocation, useOutlet } from 'react-router-dom';
import { useTagsStore } from '../../store/useTagsStore';
import { isRedirectPath } from '../../constants/routeRedirects';

/** 判断当前 Outlet 匹配到的最内层路由元素是否为 <Navigate> 重定向组件 */
function isNavigateOutlet(outlet: React.ReactNode): boolean {
  if (!React.isValidElement(outlet)) return false;
  const props = outlet.props as any;
  const matches = props?.value?.matches;
  if (Array.isArray(matches) && matches.length > 0) {
    const leafElement = matches[matches.length - 1]?.route?.element;
    if (React.isValidElement(leafElement) && leafElement.type === Navigate) {
      return true;
    }
  }
  return outlet.type === Navigate;
}

export default function KeepAliveOutlet() {
  const location = useLocation();
  const outlet = useOutlet();
  const visitedViews = useTagsStore((state) => state.visitedViews);
  const [, forceUpdate] = useState({});
  
  // Store rendered elements by pathname
  const elementsRef = useRef<Record<string, React.ReactNode>>({});

  const isTransientRedirect = isRedirectPath(location.pathname) || isNavigateOutlet(outlet);
  
  // 仅缓存真实业务页面，绝不缓存 <Navigate> 重定向路由，避免后续跳转被隐藏的 Navigate 劫持
  if (outlet && !isTransientRedirect) {
    elementsRef.current[location.pathname] = outlet;
  }

  // Cleanup elements that are no longer in visitedViews
  useEffect(() => {
    const activePaths = new Set(visitedViews.map(v => v.path));
    let changed = false;
    Object.keys(elementsRef.current).forEach(path => {
      if (isRedirectPath(path) || (!activePaths.has(path) && path !== location.pathname)) {
        delete elementsRef.current[path];
        changed = true;
      }
    });
    if (changed) {
      forceUpdate({});
    }
  }, [visitedViews, location.pathname]);
  
  return (
    <>
      {Object.entries(elementsRef.current).map(([pathname, element]) => (
        <div
          key={pathname}
          style={{ 
            display: !isTransientRedirect && location.pathname === pathname ? 'block' : 'none', 
            height: '100%' 
          }}
        >
          {element}
        </div>
      ))}
      {isTransientRedirect && outlet}
    </>
  );
}

import React, { useRef, useEffect, useState } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { useTagsStore } from '../../store/useTagsStore';

export default function KeepAliveOutlet() {
  const location = useLocation();
  const outlet = useOutlet();
  const visitedViews = useTagsStore((state) => state.visitedViews);
  const [, forceUpdate] = useState({});
  
  // Store rendered elements by pathname
  const elementsRef = useRef<Record<string, React.ReactNode>>({});
  
  // Update the current pathname's element
  if (outlet) {
    elementsRef.current[location.pathname] = outlet;
  }

  // Cleanup elements that are no longer in visitedViews
  useEffect(() => {
    const activePaths = new Set(visitedViews.map(v => v.path));
    let changed = false;
    Object.keys(elementsRef.current).forEach(path => {
      if (!activePaths.has(path) && path !== location.pathname) {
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
            display: location.pathname === pathname ? 'block' : 'none', 
            height: '100%' 
          }}
        >
          {element}
        </div>
      ))}
    </>
  );
}

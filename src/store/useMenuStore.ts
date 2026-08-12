import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { menuItems, MenuItem } from '../constants/menu';

interface MenuState {
  hiddenPaths: string[];
  // Mapping of parent path ('root' for top level) to ordered array of child paths
  menuOrderMap: Record<string, string[]>;

  toggleVisibility: (path: string, children?: string[]) => void;
  isVisible: (path: string) => boolean;
  moveMenuUp: (path: string, parentPath?: string) => void;
  moveMenuDown: (path: string, parentPath?: string) => void;
  getOrderedMenuItems: () => MenuItem[];
  resetMenuOrder: () => void;
}

// Helper to extract default order map from static menuItems
function getDefaultOrderMap(items: MenuItem[]): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  map['root'] = items.map((i) => i.path);

  function traverse(children?: MenuItem[]) {
    if (!children) return;
    children.forEach((child) => {
      if (child.children && child.children.length > 0) {
        map[child.path] = child.children.map((c) => c.path);
        traverse(child.children);
      }
    });
  }

  items.forEach((item) => {
    if (item.children && item.children.length > 0) {
      map[item.path] = item.children.map((c) => c.path);
      traverse(item.children);
    }
  });

  return map;
}

export const useMenuStore = create<MenuState>()(
  persist(
    (set, get) => ({
      hiddenPaths: [],
      menuOrderMap: getDefaultOrderMap(menuItems),

      toggleVisibility: (path) => {
        set((state) => {
          const isHidden = state.hiddenPaths.includes(path);
          let newHiddenPaths = [...state.hiddenPaths];
          if (isHidden) {
            newHiddenPaths = newHiddenPaths.filter((p) => p !== path);
          } else {
            newHiddenPaths.push(path);
          }
          return { hiddenPaths: newHiddenPaths };
        });
      },

      isVisible: (path) => !get().hiddenPaths.includes(path),

      moveMenuUp: (path, parentPath) => {
        const parentKey = parentPath || 'root';
        set((state) => {
          const currentMap = state.menuOrderMap || getDefaultOrderMap(menuItems);

          // Get static default list for fallback
          let defaultList: string[] = [];
          if (parentKey === 'root') {
            defaultList = menuItems.map((m) => m.path);
          } else {
            const findParent = (list: MenuItem[]): MenuItem | undefined => {
              for (const item of list) {
                if (item.path === parentKey) return item;
                if (item.children) {
                  const found = findParent(item.children);
                  if (found) return found;
                }
              }
              return undefined;
            };
            const parentObj = findParent(menuItems);
            defaultList = (parentObj?.children || []).map((c) => c.path);
          }

          const list = currentMap[parentKey] ? [...currentMap[parentKey]] : [...defaultList];

          // Ensure all paths from defaultList are present
          defaultList.forEach((p) => {
            if (!list.includes(p)) list.push(p);
          });

          const idx = list.indexOf(path);
          if (idx > 0) {
            const temp = list[idx];
            list[idx] = list[idx - 1];
            list[idx - 1] = temp;
          }

          return {
            menuOrderMap: {
              ...currentMap,
              [parentKey]: list,
            },
          };
        });
      },

      moveMenuDown: (path, parentPath) => {
        const parentKey = parentPath || 'root';
        set((state) => {
          const currentMap = state.menuOrderMap || getDefaultOrderMap(menuItems);

          let defaultList: string[] = [];
          if (parentKey === 'root') {
            defaultList = menuItems.map((m) => m.path);
          } else {
            const findParent = (list: MenuItem[]): MenuItem | undefined => {
              for (const item of list) {
                if (item.path === parentKey) return item;
                if (item.children) {
                  const found = findParent(item.children);
                  if (found) return found;
                }
              }
              return undefined;
            };
            const parentObj = findParent(menuItems);
            defaultList = (parentObj?.children || []).map((c) => c.path);
          }

          const list = currentMap[parentKey] ? [...currentMap[parentKey]] : [...defaultList];

          defaultList.forEach((p) => {
            if (!list.includes(p)) list.push(p);
          });

          const idx = list.indexOf(path);
          if (idx >= 0 && idx < list.length - 1) {
            const temp = list[idx];
            list[idx] = list[idx + 1];
            list[idx + 1] = temp;
          }

          return {
            menuOrderMap: {
              ...currentMap,
              [parentKey]: list,
            },
          };
        });
      },

      getOrderedMenuItems: () => {
        const { menuOrderMap } = get();
        const map = menuOrderMap || getDefaultOrderMap(menuItems);

        function sortSubList(items: MenuItem[], parentKey: string): MenuItem[] {
          const order = map[parentKey];
          if (!order) {
            return items.map((item) => {
              if (item.children && item.children.length > 0) {
                return { ...item, children: sortSubList(item.children, item.path) };
              }
              return item;
            });
          }

          const sorted = [...items].sort((a, b) => {
            const idxA = order.indexOf(a.path);
            const idxB = order.indexOf(b.path);
            const posA = idxA === -1 ? 999 : idxA;
            const posB = idxB === -1 ? 999 : idxB;
            return posA - posB;
          });

          return sorted.map((item) => {
            if (item.children && item.children.length > 0) {
              return { ...item, children: sortSubList(item.children, item.path) };
            }
            return item;
          });
        }

        return sortSubList(menuItems, 'root');
      },

      resetMenuOrder: () => {
        set({ menuOrderMap: getDefaultOrderMap(menuItems) });
      },
    }),
    {
      name: 'menu-visibility-storage',
    }
  )
);

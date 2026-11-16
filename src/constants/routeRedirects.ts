import { menuItems, MenuItem } from './menu';

const EXPLICIT_REDIRECT_PATHS = new Set<string>([
  '/product',
  '/market',
  '/app-manage',
  '/value-added/amap-store',
  '/value-added/taobao-flowcoin',
]);

function collectMenuPaths(items: MenuItem[]) {
  const leafPaths = new Set<string>();
  const parentPaths = new Set<string>();

  function walk(list: MenuItem[]) {
    for (const item of list) {
      if (item.children && item.children.length > 0) {
        parentPaths.add(item.path);
        walk(item.children);
      } else {
        leafPaths.add(item.path);
      }
    }
  }

  walk(items);
  return { leafPaths, parentPaths };
}

const { leafPaths, parentPaths } = collectMenuPaths(menuItems);

/**
 * 判断给定路径是否为纯容器/重定向路径（非真实页面组件路径）
 */
export function isRedirectPath(pathname: string): boolean {
  if (EXPLICIT_REDIRECT_PATHS.has(pathname)) return true;
  if (pathname === '/ops/app-device' || pathname.startsWith('/ops/app-device/')) return true;
  // 仅当路径是父级容器且本身不是任意叶子菜单项时，才视为重定向容器路径
  return parentPaths.has(pathname) && !leafPaths.has(pathname);
}

/**
 * 递归获取菜单节点下的第一个真实叶子路由路径，
 * 用于将面包屑中的多级父菜单解析为可直接访问的默认目标页。
 */
export function resolveFirstLeafPath(node: MenuItem): string | undefined {
  if (!node.children || node.children.length === 0) {
    return node.path;
  }
  for (const child of node.children) {
    const resolved = resolveFirstLeafPath(child);
    if (resolved) return resolved;
  }
  return undefined;
}

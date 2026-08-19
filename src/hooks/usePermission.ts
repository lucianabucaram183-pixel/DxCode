import { useMemo } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useRoleUserStore } from '../store/useRoleUserStore';

export function usePermission() {
  const authUser = useAuthStore((state) => state.user);
  const users = useRoleUserStore((state) => state.users);
  const roles = useRoleUserStore((state) => state.roles);
  const getUserEffectivePermissions = useRoleUserStore((state) => state.getUserEffectivePermissions);

  const currentUserAccount = authUser?.username || localStorage.getItem('user_name') || 'admin';

  const currentUserItem = useMemo(() => {
    return (
      users.find((u) => u.account.toLowerCase() === currentUserAccount.toLowerCase()) || {
        id: 'temp_admin',
        account: currentUserAccount,
        name: currentUserAccount,
        phone: '—',
        roles: ['超级管理员'],
        status: '启用' as const,
        createdAt: '—',
        updatedAt: '—',
        operator: '系统',
      }
    );
  }, [users, currentUserAccount]);

  const effectivePermissions = useMemo(() => {
    return getUserEffectivePermissions(currentUserAccount);
  }, [getUserEffectivePermissions, currentUserAccount, users, roles]);

  const hasMenu = (path: string): boolean => {
    if (effectivePermissions.isSuperAdmin) return true;
    if (path === '/' || path === '') return true;
    return effectivePermissions.menus.has(path);
  };

  const hasButton = (buttonKey: string): boolean => {
    if (effectivePermissions.isSuperAdmin) return true;
    return effectivePermissions.buttons.has(buttonKey);
  };

  const hasField = (pagePath: string, fieldKey: string): boolean => {
    if (effectivePermissions.isSuperAdmin) return true;
    const pageFields = effectivePermissions.fields[pagePath];
    if (!pageFields) return true; // 未特别配置则默认可见
    return pageFields.has(fieldKey);
  };

  const filterFields = <T extends { key: string }>(pagePath: string, columns: T[]): T[] => {
    if (effectivePermissions.isSuperAdmin) return columns;
    const pageFields = effectivePermissions.fields[pagePath];
    if (!pageFields) return columns;
    return columns.filter((col) => pageFields.has(col.key));
  };

  return {
    currentUser: currentUserItem,
    userRoles: currentUserItem.roles,
    isSuperAdmin: effectivePermissions.isSuperAdmin,
    effectivePermissions,
    hasMenu,
    hasButton,
    hasField,
    filterFields,
  };
}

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

  const isFieldMasked = (pagePath: string, fieldKey: string): boolean => {
    if (effectivePermissions.isSuperAdmin) return false;
    const pageMaskedFields = effectivePermissions.maskedFields?.[pagePath];
    if (!pageMaskedFields) return false;
    return pageMaskedFields.has(fieldKey);
  };

  const maskValue = (fieldKey: string, val: any): string => {
    if (val === null || val === undefined || val === '') return '—';
    const str = String(val).trim();
    if (!str || str === '—') return '—';

    // 银行卡号 / 结算账号
    if (
      fieldKey.toLowerCase().includes('card') ||
      fieldKey.toLowerCase().includes('account') ||
      fieldKey === 'settlementPersonCardNo' ||
      fieldKey === 'settlementAccount'
    ) {
      if (str.length > 8) {
        return `${str.slice(0, 4)} **** **** ${str.slice(-4)}`;
      }
      return `${str.slice(0, 2)} **** ${str.slice(-2)}`;
    }

    // 手机号
    if (fieldKey.toLowerCase().includes('phone') || fieldKey.toLowerCase().includes('mobile')) {
      if (str.length === 11) {
        return `${str.slice(0, 3)}****${str.slice(7)}`;
      }
      if (str.length > 6) {
        return `${str.slice(0, 3)}****${str.slice(-2)}`;
      }
    }

    // 身份证号
    if (fieldKey.toLowerCase().includes('idcard') || fieldKey.toLowerCase().includes('identity')) {
      if (str.length >= 15) {
        return `${str.slice(0, 4)}**********${str.slice(-4)}`;
      }
    }

    // 通用文本脱敏
    if (str.length > 6) {
      return `${str.slice(0, 2)}****${str.slice(-2)}`;
    }
    if (str.length > 2) {
      return `${str[0]}*${str.slice(-1)}`;
    }
    return '***';
  };

  const formatFieldValue = (pagePath: string, fieldKey: string, rawValue: any): string => {
    if (rawValue === null || rawValue === undefined || rawValue === '') return '—';
    if (isFieldMasked(pagePath, fieldKey)) {
      return maskValue(fieldKey, rawValue);
    }
    return String(rawValue);
  };

  const filterFields = <T extends { key: string }>(pagePath: string, columns: T[]): T[] => {
    if (effectivePermissions.isSuperAdmin) return columns;
    const pageFields = effectivePermissions.fields[pagePath];
    if (!pageFields) return columns;
    return columns.filter((col) => pageFields.has(col.key));
  };

  return {
    currentUser: currentUserItem,
    currentUserAccount,
    userRoles: currentUserItem.roles,
    isSuperAdmin: effectivePermissions.isSuperAdmin,
    effectivePermissions,
    hasMenu,
    hasButton,
    hasField,
    isFieldMasked,
    maskValue,
    formatFieldValue,
    filterFields,
  };
}

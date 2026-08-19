import { useState, useMemo } from 'react';
import { useRoleUserStore, RoleItem } from '../../../store/useRoleUserStore';
import {
  PAGE_PERMISSION_CONFIGS,
  getAllSystemMenuPaths,
  getAllSystemButtonKeys,
  getAllSystemFieldsMap,
} from '../../../constants/permissions';
import { menuItems } from '../../../constants/menu';

export function useRoleViewModel() {
  const roles = useRoleUserStore((state) => state.roles);
  const users = useRoleUserStore((state) => state.users);
  const addRole = useRoleUserStore((state) => state.addRole);
  const updateRole = useRoleUserStore((state) => state.updateRole);
  const deleteRole = useRoleUserStore((state) => state.deleteRole);
  const updateRolePermissions = useRoleUserStore((state) => state.updateRolePermissions);
  const bindUsersToRole = useRoleUserStore((state) => state.bindUsersToRole);

  // ─── 筛选条件 ───
  const [roleNameFilter, setRoleNameFilter] = useState('');
  const [operatorFilter, setOperatorFilter] = useState('');
  const [createTimeRange, setCreateTimeRange] = useState<[string, string]>(['', '']);
  const [updateTimeRange, setUpdateTimeRange] = useState<[string, string]>(['', '']);

  // ─── 分页 ───
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── Toast 提示 ───
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // ─── 过滤后的角色列表 ───
  const filteredRoles = useMemo(() => {
    return roles.filter((role) => {
      if (roleNameFilter && !role.name.toLowerCase().includes(roleNameFilter.toLowerCase().trim())) {
        return false;
      }
      if (operatorFilter && !role.operator.toLowerCase().includes(operatorFilter.toLowerCase().trim())) {
        return false;
      }
      if (createTimeRange[0] && role.createdAt < createTimeRange[0]) {
        return false;
      }
      if (createTimeRange[1] && role.createdAt > `${createTimeRange[1]} 23:59:59`) {
        return false;
      }
      if (updateTimeRange[0] && role.updatedAt < updateTimeRange[0]) {
        return false;
      }
      if (updateTimeRange[1] && role.updatedAt > `${updateTimeRange[1]} 23:59:59`) {
        return false;
      }
      return true;
    });
  }, [roles, roleNameFilter, operatorFilter, createTimeRange, updateTimeRange]);

  const paginatedRoles = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRoles.slice(start, start + pageSize);
  }, [filteredRoles, currentPage, pageSize]);

  const handleResetFilters = () => {
    setRoleNameFilter('');
    setOperatorFilter('');
    setCreateTimeRange(['', '']);
    setUpdateTimeRange(['', '']);
    setCurrentPage(1);
  };

  // ─── 新增 / 编辑 角色弹窗 ───
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleItem | null>(null);
  const [roleFormName, setRoleFormName] = useState('');
  const [roleFormRemark, setRoleFormRemark] = useState('');
  const [roleFormError, setRoleFormError] = useState('');

  const openAddRoleModal = () => {
    setEditingRole(null);
    setRoleFormName('');
    setRoleFormRemark('');
    setRoleFormError('');
    setIsRoleModalOpen(true);
  };

  const openEditRoleModal = (role: RoleItem) => {
    setEditingRole(role);
    setRoleFormName(role.name);
    setRoleFormRemark(role.remark || '');
    setRoleFormError('');
    setIsRoleModalOpen(true);
  };

  const handleSaveRole = () => {
    if (!roleFormName.trim()) {
      setRoleFormError('角色名称为必填项！');
      return;
    }

    if (editingRole) {
      const res = updateRole(editingRole.id, {
        name: roleFormName,
        remark: roleFormRemark,
      });
      if (!res.success) {
        setRoleFormError(res.message);
        return;
      }
      showToast(res.message, 'success');
    } else {
      const res = addRole(roleFormName, roleFormRemark);
      if (!res.success) {
        setRoleFormError(res.message);
        return;
      }
      showToast(res.message, 'success');
    }

    setIsRoleModalOpen(false);
  };

  // ─── 删除角色二次确认 ───
  const [deleteTargetRole, setDeleteTargetRole] = useState<RoleItem | null>(null);

  const handleDeleteRole = (role: RoleItem) => {
    setDeleteTargetRole(role);
  };

  const confirmDeleteRole = () => {
    if (!deleteTargetRole) return;
    const res = deleteRole(deleteTargetRole.id);
    if (res.success) {
      showToast(res.message, 'success');
    } else {
      showToast(res.message, 'error');
    }
    setDeleteTargetRole(null);
  };

  // ─── 关联用户弹窗 ───
  const [bindUsersModalRole, setBindUsersModalRole] = useState<RoleItem | null>(null);
  const [selectedUserIdsForBind, setSelectedUserIdsForBind] = useState<string[]>([]);

  const openBindUsersModal = (role: RoleItem) => {
    setBindUsersModalRole(role);
    const alreadyBoundIds = users.filter((u) => u.roles.includes(role.name)).map((u) => u.id);
    setSelectedUserIdsForBind(alreadyBoundIds);
  };

  const toggleUserBindSelection = (userId: string) => {
    if (selectedUserIdsForBind.includes(userId)) {
      setSelectedUserIdsForBind(selectedUserIdsForBind.filter((id) => id !== userId));
    } else {
      setSelectedUserIdsForBind([...selectedUserIdsForBind, userId]);
    }
  };

  const handleSaveBindUsers = () => {
    if (!bindUsersModalRole) return;
    bindUsersToRole(bindUsersModalRole.name, selectedUserIdsForBind);
    showToast(`已成功为角色【${bindUsersModalRole.name}】关联 ${selectedUserIdsForBind.length} 位员工！`, 'success');
    setBindUsersModalRole(null);
  };

  // ─── 权限配置弹窗 ───
  const [permModalRole, setPermModalRole] = useState<RoleItem | null>(null);
  const [permActiveTab, setPermActiveTab] = useState<'menus' | 'buttons' | 'fields'>('menus');
  const [selectedMenuPaths, setSelectedMenuPaths] = useState<Set<string>>(new Set());
  const [selectedButtonKeys, setSelectedButtonKeys] = useState<Set<string>>(new Set());
  const [selectedFieldKeysMap, setSelectedFieldKeysMap] = useState<Record<string, Set<string>>>({});

  const openPermissionModal = (role: RoleItem) => {
    setPermModalRole(role);
    setPermActiveTab('menus');
    setSelectedMenuPaths(new Set(role.permissions.menus || ['/']));
    setSelectedButtonKeys(new Set(role.permissions.buttons || []));

    const fieldsMap: Record<string, Set<string>> = {};
    const rawFields = role.permissions.fields || getAllSystemFieldsMap();
    Object.keys(rawFields).forEach((path) => {
      fieldsMap[path] = new Set(rawFields[path]);
    });
    setSelectedFieldKeysMap(fieldsMap);
  };

  // 菜单切换
  const toggleMenuSelection = (path: string, childPaths?: string[]) => {
    const next = new Set(selectedMenuPaths);
    if (next.has(path)) {
      next.delete(path);
      if (childPaths) {
        childPaths.forEach((cp) => next.delete(cp));
      }
    } else {
      next.add(path);
      if (childPaths) {
        childPaths.forEach((cp) => next.add(cp));
      }
    }
    setSelectedMenuPaths(next);
  };

  // 按钮切换
  const toggleButtonSelection = (key: string) => {
    const next = new Set(selectedButtonKeys);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    setSelectedButtonKeys(next);
  };

  // 字段切换
  const toggleFieldSelection = (pagePath: string, fieldKey: string) => {
    const nextMap = { ...selectedFieldKeysMap };
    const fieldSet = new Set(nextMap[pagePath] || []);
    if (fieldSet.has(fieldKey)) {
      fieldSet.delete(fieldKey);
    } else {
      fieldSet.add(fieldKey);
    }
    nextMap[pagePath] = fieldSet;
    setSelectedFieldKeysMap(nextMap);
  };

  // 一键全选当前 Tab
  const handleSelectAllInTab = () => {
    if (permActiveTab === 'menus') {
      setSelectedMenuPaths(new Set(getAllSystemMenuPaths()));
    } else if (permActiveTab === 'buttons') {
      setSelectedButtonKeys(new Set(getAllSystemButtonKeys()));
    } else {
      const allFieldsMap = getAllSystemFieldsMap();
      const nextMap: Record<string, Set<string>> = {};
      Object.keys(allFieldsMap).forEach((p) => {
        nextMap[p] = new Set(allFieldsMap[p]);
      });
      setSelectedFieldKeysMap(nextMap);
    }
    showToast(`已全选当前【${permActiveTab === 'menus' ? '菜单权限' : permActiveTab === 'buttons' ? '功能按钮权限' : '数据字段权限'}】！`, 'info');
  };

  // 一键清空当前 Tab
  const handleDeselectAllInTab = () => {
    if (permActiveTab === 'menus') {
      setSelectedMenuPaths(new Set(['/'])); // 保留首页
    } else if (permActiveTab === 'buttons') {
      setSelectedButtonKeys(new Set());
    } else {
      setSelectedFieldKeysMap({});
    }
    showToast(`已清空当前【${permActiveTab === 'menus' ? '菜单权限' : permActiveTab === 'buttons' ? '功能按钮权限' : '数据字段权限'}】！`, 'info');
  };

  // 保存权限配置
  const handleSavePermissions = () => {
    if (!permModalRole) return;

    // 转换 fields map 为 Record<string, string[]>
    const fieldsPayload: Record<string, string[]> = {};
    Object.keys(selectedFieldKeysMap).forEach((p) => {
      fieldsPayload[p] = Array.from(selectedFieldKeysMap[p]);
    });

    updateRolePermissions(permModalRole.id, {
      menus: Array.from(selectedMenuPaths),
      buttons: Array.from(selectedButtonKeys),
      fields: fieldsPayload,
    });

    showToast(`角色【${permModalRole.name}】的权限配置已成功保存！`, 'success');
    setPermModalRole(null);
  };

  return {
    // 列表与筛选
    roles,
    users,
    filteredRoles,
    paginatedRoles,
    currentPage,
    pageSize,
    setCurrentPage,
    setPageSize,
    roleNameFilter,
    setRoleNameFilter,
    operatorFilter,
    setOperatorFilter,
    createTimeRange,
    setCreateTimeRange,
    updateTimeRange,
    setUpdateTimeRange,
    handleResetFilters,
    toastMsg,
    showToast,

    // 新增 / 编辑
    isRoleModalOpen,
    setIsRoleModalOpen,
    editingRole,
    roleFormName,
    setRoleFormName,
    roleFormRemark,
    setRoleFormRemark,
    roleFormError,
    setRoleFormError,
    openAddRoleModal,
    openEditRoleModal,
    handleSaveRole,

    // 删除
    deleteTargetRole,
    setDeleteTargetRole,
    handleDeleteRole,
    confirmDeleteRole,

    // 关联用户
    bindUsersModalRole,
    setBindUsersModalRole,
    selectedUserIdsForBind,
    openBindUsersModal,
    toggleUserBindSelection,
    handleSaveBindUsers,

    // 权限配置
    permModalRole,
    setPermModalRole,
    permActiveTab,
    setPermActiveTab,
    selectedMenuPaths,
    selectedButtonKeys,
    selectedFieldKeysMap,
    openPermissionModal,
    toggleMenuSelection,
    toggleButtonSelection,
    toggleFieldSelection,
    handleSelectAllInTab,
    handleDeselectAllInTab,
    handleSavePermissions,
  };
}

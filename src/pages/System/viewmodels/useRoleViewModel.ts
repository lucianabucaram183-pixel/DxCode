import { useState, useMemo } from 'react';
import { useRoleUserStore, RoleItem } from '../../../store/useRoleUserStore';
import {
  PAGE_PERMISSION_CONFIGS,
  getAllSystemMenuPaths,
  getAllSystemButtonKeys,
  getAllSystemFieldsMap,
  getUnifiedPermissionModules,
  UnifiedModulePermission,
  UnifiedMenuPermissionItem,
} from '../../../constants/permissions';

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

  // ─── 三合一整合权限配置 ───
  const [permModalRole, setPermModalRole] = useState<RoleItem | null>(null);
  const [selectedMenuPaths, setSelectedMenuPaths] = useState<Set<string>>(new Set());
  const [selectedButtonKeys, setSelectedButtonKeys] = useState<Set<string>>(new Set());
  const [selectedFieldKeysMap, setSelectedFieldKeysMap] = useState<Record<string, Set<string>>>({});
  const [selectedMaskedFieldsMap, setSelectedMaskedFieldsMap] = useState<Record<string, Set<string>>>({});
  const [permSearchKeyword, setPermSearchKeyword] = useState('');
  const [expandedModuleNames, setExpandedModuleNames] = useState<Set<string>>(new Set());

  // 全量一体化三维权限模块树
  const allUnifiedModules = useMemo(() => getUnifiedPermissionModules(), []);

  const openPermissionModal = (role: RoleItem) => {
    // 始终从 store 获取最新的该角色完整数据
    const latestRole = useRoleUserStore.getState().roles.find((r) => r.id === role.id) || role;
    setPermModalRole(latestRole);
    setPermSearchKeyword('');
    
    // 还原已保存的菜单勾选
    setSelectedMenuPaths(new Set(latestRole.permissions?.menus || ['/']));
    
    // 还原已保存的按钮勾选
    setSelectedButtonKeys(new Set(latestRole.permissions?.buttons || []));

    // 还原已保存的数据列字段勾选（精准加载，不被默认值意外覆盖）
    const fieldsMap: Record<string, Set<string>> = {};
    const rawFields = latestRole.permissions?.fields || {};
    Object.keys(rawFields).forEach((path) => {
      if (Array.isArray(rawFields[path])) {
        fieldsMap[path] = new Set(rawFields[path]);
      }
    });
    setSelectedFieldKeysMap(fieldsMap);

    // 还原已保存的数据脱敏字段
    const maskedMap: Record<string, Set<string>> = {};
    const rawMasked = latestRole.permissions?.maskedFields || {};
    Object.keys(rawMasked).forEach((path) => {
      if (Array.isArray(rawMasked[path])) {
        maskedMap[path] = new Set(rawMasked[path]);
      }
    });
    setSelectedMaskedFieldsMap(maskedMap);

    // 默认展开所有模块
    setExpandedModuleNames(new Set(allUnifiedModules.map((m) => m.moduleName)));
  };

  // 展开 / 收起单个模块
  const toggleModuleExpand = (moduleName: string) => {
    const next = new Set(expandedModuleNames);
    if (next.has(moduleName)) {
      next.delete(moduleName);
    } else {
      next.add(moduleName);
    }
    setExpandedModuleNames(next);
  };

  // 一键全部展开 / 全部收起
  const toggleAllModulesExpand = (expand: boolean) => {
    if (expand) {
      setExpandedModuleNames(new Set(allUnifiedModules.map((m) => m.moduleName)));
    } else {
      setExpandedModuleNames(new Set());
    }
  };

  // 勾选 / 取消整个一级模块菜单（级联控制其所有子页面菜单、按钮及字段）
  const toggleModuleMenuSelection = (mod: UnifiedModulePermission) => {
    const nextMenus = new Set(selectedMenuPaths);
    const nextBtns = new Set(selectedButtonKeys);
    const nextMap = { ...selectedFieldKeysMap };

    const isModChecked = nextMenus.has(mod.modulePath);

    if (isModChecked) {
      // 取消勾选本模块：彻底移除该模块路径及所有子页面路径、按钮和字段
      nextMenus.delete(mod.modulePath);
      mod.items.forEach((it) => {
        nextMenus.delete(it.path);
        it.buttons.forEach((b) => nextBtns.delete(b.key));
        delete nextMap[it.path];
      });
    } else {
      // 勾选本模块：添加该模块路径及所有子页面路径，并赋予默认字段
      nextMenus.add(mod.modulePath);
      mod.items.forEach((it) => {
        nextMenus.add(it.path);
        nextMap[it.path] = new Set(it.fields.map((f) => f.key));
      });
    }

    setSelectedMenuPaths(nextMenus);
    setSelectedButtonKeys(nextBtns);
    setSelectedFieldKeysMap(nextMap);
  };

  // 勾选 / 取消单个子菜单
  const toggleMenuSelection = (path: string, parentPath?: string) => {
    const nextMenus = new Set(selectedMenuPaths);
    const nextBtns = new Set(selectedButtonKeys);
    const nextMap = { ...selectedFieldKeysMap };

    if (nextMenus.has(path)) {
      // 取消该子菜单
      nextMenus.delete(path);
      // 清空该子菜单对应的按钮和字段
      const currentItem = allUnifiedModules.flatMap((m) => m.items).find((it) => it.path === path);
      if (currentItem) {
        currentItem.buttons.forEach((b) => nextBtns.delete(b.key));
      }
      delete nextMap[path];

      // 如果当前模块下的所有子菜单都已被取消，则自动取消父级模块勾选
      if (parentPath) {
        const parentMod = allUnifiedModules.find((m) => m.modulePath === parentPath);
        if (parentMod) {
          const hasAnyChildChecked = parentMod.items.some((it) => nextMenus.has(it.path));
          if (!hasAnyChildChecked) {
            nextMenus.delete(parentPath);
          }
        }
      }
    } else {
      // 勾选该子菜单
      nextMenus.add(path);
      if (parentPath) {
        nextMenus.add(parentPath);
      }
      // 默认勾选该子菜单下的所有字段
      const currentItem = allUnifiedModules.flatMap((m) => m.items).find((it) => it.path === path);
      if (currentItem && currentItem.fields.length > 0) {
        nextMap[path] = new Set(currentItem.fields.map((f) => f.key));
      }
    }

    setSelectedMenuPaths(nextMenus);
    setSelectedButtonKeys(nextBtns);
    setSelectedFieldKeysMap(nextMap);
  };

  // 勾选 / 取消单个功能按钮（勾选按钮时自动确保菜单及父级模块被勾选）
  const toggleButtonSelection = (key: string, pagePath: string, parentPath?: string) => {
    const nextBtns = new Set(selectedButtonKeys);
    const nextMenus = new Set(selectedMenuPaths);

    if (nextBtns.has(key)) {
      nextBtns.delete(key);
    } else {
      nextBtns.add(key);
      nextMenus.add(pagePath);
      if (parentPath) nextMenus.add(parentPath);
    }
    setSelectedButtonKeys(nextBtns);
    setSelectedMenuPaths(nextMenus);
  };

  // 勾选 / 取消单个数据字段（勾选字段时自动确保菜单及父级模块被勾选）
  const toggleFieldSelection = (pagePath: string, fieldKey: string, parentPath?: string) => {
    const nextMap = { ...selectedFieldKeysMap };
    const fieldSet = new Set(nextMap[pagePath] || []);
    const nextMenus = new Set(selectedMenuPaths);

    if (fieldSet.has(fieldKey)) {
      fieldSet.delete(fieldKey);
    } else {
      fieldSet.add(fieldKey);
      nextMenus.add(pagePath);
      if (parentPath) nextMenus.add(parentPath);
    }
    nextMap[pagePath] = fieldSet;
    setSelectedFieldKeysMap(nextMap);
    setSelectedMenuPaths(nextMenus);
  };

  // 【页面级快捷控制】一键全选/取消该页面的全部操作按钮
  const togglePageAllButtons = (item: UnifiedMenuPermissionItem, parentPath?: string) => {
    if (item.buttons.length === 0) return;
    const nextBtns = new Set(selectedButtonKeys);
    const nextMenus = new Set(selectedMenuPaths);

    const allChecked = item.buttons.every((b) => nextBtns.has(b.key));
    if (allChecked) {
      item.buttons.forEach((b) => nextBtns.delete(b.key));
    } else {
      item.buttons.forEach((b) => nextBtns.add(b.key));
      nextMenus.add(item.path);
      if (parentPath) nextMenus.add(parentPath);
    }

    setSelectedButtonKeys(nextBtns);
    setSelectedMenuPaths(nextMenus);
  };

  // 【页面级快捷控制】一键全选/取消该页面的全部数据列字段
  const togglePageAllFields = (item: UnifiedMenuPermissionItem, parentPath?: string) => {
    if (item.fields.length === 0) return;
    const nextMap = { ...selectedFieldKeysMap };
    const fieldSet = new Set(nextMap[item.path] || []);
    const nextMenus = new Set(selectedMenuPaths);

    const allChecked = item.fields.every((f) => fieldSet.has(f.key));
    if (allChecked) {
      nextMap[item.path] = new Set();
    } else {
      nextMap[item.path] = new Set(item.fields.map((f) => f.key));
      nextMenus.add(item.path);
      if (parentPath) nextMenus.add(parentPath);
    }

    setSelectedFieldKeysMap(nextMap);
    setSelectedMenuPaths(nextMenus);
  };

  // 【模块级快捷控制】一键全选/取消整个大模块下的所有菜单、所有按钮和所有字段
  const toggleModuleAll = (mod: UnifiedModulePermission) => {
    const nextMenus = new Set(selectedMenuPaths);
    const nextBtns = new Set(selectedButtonKeys);
    const nextMap = { ...selectedFieldKeysMap };

    // 检查该模块是否已全选
    const isModMenuChecked = nextMenus.has(mod.modulePath);
    const areAllItemsChecked = mod.items.every((it) => {
      const isItemChecked = nextMenus.has(it.path);
      const areBtnsChecked = it.buttons.every((b) => nextBtns.has(b.key));
      const pageFields = nextMap[it.path] || new Set();
      const areFieldsChecked = it.fields.every((f) => pageFields.has(f.key));
      return isItemChecked && areBtnsChecked && areFieldsChecked;
    });

    if (isModMenuChecked && areAllItemsChecked) {
      // 全部取消本模块
      nextMenus.delete(mod.modulePath);
      mod.items.forEach((it) => {
        nextMenus.delete(it.path);
        it.buttons.forEach((b) => nextBtns.delete(b.key));
        delete nextMap[it.path];
      });
    } else {
      // 全部选中本模块
      nextMenus.add(mod.modulePath);
      mod.items.forEach((it) => {
        nextMenus.add(it.path);
        it.buttons.forEach((b) => nextBtns.add(b.key));
        nextMap[it.path] = new Set(it.fields.map((f) => f.key));
      });
    }

    setSelectedMenuPaths(nextMenus);
    setSelectedButtonKeys(nextBtns);
    setSelectedFieldKeysMap(nextMap);
  };

  // 【全局快捷控制】一键全选系统全部权限
  const handleSelectAllGlobal = () => {
    setSelectedMenuPaths(new Set(getAllSystemMenuPaths()));
    setSelectedButtonKeys(new Set(getAllSystemButtonKeys()));

    const allFieldsMap = getAllSystemFieldsMap();
    const nextMap: Record<string, Set<string>> = {};
    Object.keys(allFieldsMap).forEach((p) => {
      nextMap[p] = new Set(allFieldsMap[p]);
    });
    setSelectedFieldKeysMap(nextMap);

    showToast('已一键勾选系统全部菜单、全部功能操作按钮及全部数据列字段！', 'success');
  };

  // 【全局快捷控制】一键清空所有权限选择
  const handleDeselectAllGlobal = () => {
    setSelectedMenuPaths(new Set(['/']));
    setSelectedButtonKeys(new Set());
    setSelectedFieldKeysMap({});
    showToast('已清空全部权限选择！', 'info');
  };

  // ─── 脱敏字段多选快捷操作 ───
  const togglePageMaskedField = (pagePath: string, fieldKey: string) => {
    const nextMap = { ...selectedMaskedFieldsMap };
    const maskedSet = new Set(nextMap[pagePath] || []);
    if (maskedSet.has(fieldKey)) {
      maskedSet.delete(fieldKey);
    } else {
      maskedSet.add(fieldKey);
    }
    nextMap[pagePath] = maskedSet;
    setSelectedMaskedFieldsMap(nextMap);
  };

  const setPageMaskedFields = (pagePath: string, fieldKeys: string[]) => {
    const nextMap = { ...selectedMaskedFieldsMap };
    nextMap[pagePath] = new Set(fieldKeys);
    setSelectedMaskedFieldsMap(nextMap);
  };

  const clearPageMaskedFields = (pagePath: string) => {
    const nextMap = { ...selectedMaskedFieldsMap };
    delete nextMap[pagePath];
    setSelectedMaskedFieldsMap(nextMap);
  };

  // 保存权限配置
  const handleSavePermissions = () => {
    if (!permModalRole) return;

    const fieldsPayload: Record<string, string[]> = {};
    Object.keys(selectedFieldKeysMap).forEach((p) => {
      const set = selectedFieldKeysMap[p];
      if (set && set.size > 0) {
        fieldsPayload[p] = Array.from(set);
      }
    });

    const maskedFieldsPayload: Record<string, string[]> = {};
    Object.keys(selectedMaskedFieldsMap).forEach((p) => {
      const set = selectedMaskedFieldsMap[p];
      if (set && set.size > 0) {
        maskedFieldsPayload[p] = Array.from(set);
      }
    });

    updateRolePermissions(permModalRole.id, {
      menus: Array.from(selectedMenuPaths),
      buttons: Array.from(selectedButtonKeys),
      fields: fieldsPayload,
      maskedFields: maskedFieldsPayload,
    });

    showToast(`角色【${permModalRole.name}】的权限配置已成功保存！`, 'success');
    setPermModalRole(null);
  };

  // 搜索关键字过滤后的模块列表
  const filteredUnifiedModules = useMemo(() => {
    if (!permSearchKeyword.trim()) return allUnifiedModules;
    const q = permSearchKeyword.toLowerCase().trim();

    return allUnifiedModules
      .map((mod) => {
        const isModMatch = mod.moduleName.toLowerCase().includes(q);

        const matchedItems = mod.items.filter((item) => {
          const isItemMatch = item.name.toLowerCase().includes(q);
          const hasBtnMatch = item.buttons.some((b) => b.name.toLowerCase().includes(q));
          const hasFieldMatch = item.fields.some((f) => f.name.toLowerCase().includes(q));
          return isItemMatch || hasBtnMatch || hasFieldMatch;
        });

        if (isModMatch || matchedItems.length > 0) {
          return {
            ...mod,
            items: isModMatch ? mod.items : matchedItems,
          };
        }
        return null;
      })
      .filter(Boolean) as UnifiedModulePermission[];
  }, [allUnifiedModules, permSearchKeyword]);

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

    // 三合一整合权限配置
    permModalRole,
    setPermModalRole,
    selectedMenuPaths,
    selectedButtonKeys,
    selectedFieldKeysMap,
    selectedMaskedFieldsMap,
    permSearchKeyword,
    setPermSearchKeyword,
    expandedModuleNames,
    toggleModuleExpand,
    toggleAllModulesExpand,
    filteredUnifiedModules,
    openPermissionModal,
    toggleModuleMenuSelection,
    toggleMenuSelection,
    toggleButtonSelection,
    toggleFieldSelection,
    togglePageAllButtons,
    togglePageAllFields,
    togglePageMaskedField,
    setPageMaskedFields,
    clearPageMaskedFields,
    toggleModuleAll,
    handleSelectAllGlobal,
    handleDeselectAllGlobal,
    handleSavePermissions,
  };
}

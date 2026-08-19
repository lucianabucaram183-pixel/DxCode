import { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { useRoleUserStore, UserItem } from '../../../store/useRoleUserStore';
import {
  getUnifiedPermissionModules,
  UnifiedModulePermission,
} from '../../../constants/permissions';

export function useUserViewModel() {
  const users = useRoleUserStore((state) => state.users);
  const roles = useRoleUserStore((state) => state.roles);
  const addUser = useRoleUserStore((state) => state.addUser);
  const batchAddUsers = useRoleUserStore((state) => state.batchAddUsers);
  const updateUser = useRoleUserStore((state) => state.updateUser);
  const toggleUserStatus = useRoleUserStore((state) => state.toggleUserStatus);
  const deleteUser = useRoleUserStore((state) => state.deleteUser);
  const getUserEffectivePermissions = useRoleUserStore((state) => state.getUserEffectivePermissions);

  // ─── 筛选条件 ───
  const [accountFilter, setAccountFilter] = useState('');
  const [nameFilter, setNameFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [createTimeRange, setCreateTimeRange] = useState<[string, string]>(['', '']);
  const [updateTimeRange, setUpdateTimeRange] = useState<[string, string]>(['', '']);
  const [operatorFilter, setOperatorFilter] = useState('');

  // ─── 分页 ───
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── Toast ───
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // ─── 过滤后用户列表 ───
  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      if (accountFilter && !user.account.toLowerCase().includes(accountFilter.toLowerCase().trim())) {
        return false;
      }
      if (nameFilter && !user.name.toLowerCase().includes(nameFilter.toLowerCase().trim())) {
        return false;
      }
      if (roleFilter !== 'ALL' && !user.roles.includes(roleFilter)) {
        return false;
      }
      if (statusFilter !== 'ALL' && user.status !== statusFilter) {
        return false;
      }
      if (operatorFilter && !user.operator.toLowerCase().includes(operatorFilter.toLowerCase().trim())) {
        return false;
      }
      if (createTimeRange[0] && user.createdAt < createTimeRange[0]) {
        return false;
      }
      if (createTimeRange[1] && user.createdAt > `${createTimeRange[1]} 23:59:59`) {
        return false;
      }
      if (updateTimeRange[0] && user.updatedAt < updateTimeRange[0]) {
        return false;
      }
      if (updateTimeRange[1] && user.updatedAt > `${updateTimeRange[1]} 23:59:59`) {
        return false;
      }
      return true;
    });
  }, [users, accountFilter, nameFilter, roleFilter, statusFilter, operatorFilter, createTimeRange, updateTimeRange]);

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  const handleResetFilters = () => {
    setAccountFilter('');
    setNameFilter('');
    setRoleFilter('ALL');
    setStatusFilter('ALL');
    setOperatorFilter('');
    setCreateTimeRange(['', '']);
    setUpdateTimeRange(['', '']);
    setCurrentPage(1);
  };

  // ─── 新增员工单条弹窗 ───
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addFormAccount, setAddFormAccount] = useState('');
  const [addFormName, setAddFormName] = useState('');
  const [addFormPhone, setAddFormPhone] = useState('');
  const [addFormRoles, setAddFormRoles] = useState<string[]>([]);
  const [addFormError, setAddFormError] = useState('');

  const openAddModal = () => {
    setAddFormAccount('');
    setAddFormName('');
    setAddFormPhone('');
    setAddFormRoles(['渠道业务员']);
    setAddFormError('');
    setIsAddModalOpen(true);
  };

  const handleSaveAddUser = () => {
    if (!addFormAccount.trim() || !addFormName.trim() || !addFormPhone.trim()) {
      setAddFormError('请完整填写账号、姓名和手机号！');
      return;
    }
    if (addFormRoles.length === 0) {
      setAddFormError('请至少选择一个绑定角色！');
      return;
    }

    const res = addUser({
      account: addFormAccount,
      name: addFormName,
      phone: addFormPhone,
      roles: addFormRoles,
      password: '123456',
    });

    if (!res.success) {
      setAddFormError(res.message);
      return;
    }

    showToast(res.message, 'success');
    setIsAddModalOpen(false);
  };

  // ─── 编辑员工弹窗 ───
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [editFormName, setEditFormName] = useState('');
  const [editFormPhone, setEditFormPhone] = useState('');
  const [editFormRoles, setEditFormRoles] = useState<string[]>([]);
  const [editFormError, setEditFormError] = useState('');

  const openEditModal = (user: UserItem) => {
    setEditingUser(user);
    setEditFormName(user.name);
    setEditFormPhone(user.phone);
    setEditFormRoles(user.roles);
    setEditFormError('');
    setIsEditModalOpen(true);
  };

  const handleSaveEditUser = () => {
    if (!editingUser) return;
    if (!editFormName.trim() || !editFormPhone.trim()) {
      setEditFormError('姓名和手机号不能为空！');
      return;
    }
    if (editFormRoles.length === 0) {
      setEditFormError('请至少绑定一个角色！');
      return;
    }

    const res = updateUser(editingUser.id, {
      name: editFormName.trim(),
      phone: editFormPhone.trim(),
      roles: editFormRoles,
    });

    if (!res.success) {
      setEditFormError(res.message);
      return;
    }

    showToast(`员工【${editFormName}】信息修改成功！`, 'success');
    setIsEditModalOpen(false);
  };

  // ─── 禁用/启用 二次确认 ───
  const [statusConfirmUser, setStatusConfirmUser] = useState<UserItem | null>(null);

  const handleToggleStatus = (user: UserItem) => {
    if (user.account === 'admin') {
      showToast('内置超级管理员账号 admin 不可禁用！', 'error');
      return;
    }
    if (user.status === '启用') {
      setStatusConfirmUser(user);
    } else {
      toggleUserStatus(user.id);
      showToast(`员工【${user.name}】已重新启用！`, 'success');
    }
  };

  const confirmToggleStatus = () => {
    if (!statusConfirmUser) return;
    toggleUserStatus(statusConfirmUser.id);
    showToast(`员工【${statusConfirmUser.name}】已被禁用，禁用后将无法登录系统！`, 'info');
    setStatusConfirmUser(null);
  };

  // ─── 删除员工二次确认 ───
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<UserItem | null>(null);

  const handleDeleteUser = (user: UserItem) => {
    setDeleteConfirmUser(user);
  };

  const confirmDeleteUser = () => {
    if (!deleteConfirmUser) return;
    const res = deleteUser(deleteConfirmUser.id);
    if (res.success) {
      showToast(res.message, 'success');
    } else {
      showToast(res.message, 'error');
    }
    setDeleteConfirmUser(null);
  };

  // ─── 批量导入弹窗 ───
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [batchStep, setBatchStep] = useState<1 | 2>(1);
  const [batchFileName, setBatchFileName] = useState<string | null>(null);
  const [batchParsedData, setBatchParsedData] = useState<Array<{ account: string; name: string; phone: string; roles: string[] }>>([]);
  const [batchError, setBatchError] = useState<string | null>(null);

  const openBatchModal = () => {
    setBatchStep(1);
    setBatchFileName(null);
    setBatchParsedData([]);
    setBatchError(null);
    setIsBatchModalOpen(true);
  };

  // 下载标准导入模板
  const handleDownloadTemplate = () => {
    const templateRows = [
      {
        账号: 'zhangsan',
        姓名: '张三',
        手机号: '13800000001',
        角色: '运营专员/渠道业务员',
      },
      {
        账号: 'lisi_finance',
        姓名: '李四',
        手机号: '13800000002',
        角色: '财务主管',
      },
      {
        账号: 'wangwu_risk',
        姓名: '王五',
        手机号: '13800000003',
        角色: '风控合规专员',
      },
    ];

    const ws = XLSX.utils.json_to_sheet(templateRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '员工导入模板');
    XLSX.writeFile(wb, '员工用户批量新增导入模板.xlsx');
    showToast('员工批量新增导入模板下载成功！', 'success');
  };

  // 上传与解析 Excel 文件
  const handleFileUpload = (file: File) => {
    setBatchFileName(file.name);
    setBatchError(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rawJson: any[] = XLSX.utils.sheet_to_json(sheet);

        if (!rawJson || rawJson.length === 0) {
          setBatchError('上传的表格中未检测到有效数据，请检查模板格式！');
          return;
        }

        const parsedList = rawJson.map((row) => {
          const account = (row['账号'] || row['登录账号'] || row['account'] || '').toString().trim();
          const name = (row['姓名'] || row['员工姓名'] || row['name'] || '').toString().trim();
          const phone = (row['手机号'] || row['联系电话'] || row['phone'] || '').toString().trim();
          const roleStr = (row['角色'] || row['绑定角色'] || row['roles'] || '').toString().trim();
          const roles = roleStr
            ? roleStr.split(/[/,，、|]/).map((r: string) => r.trim()).filter(Boolean)
            : ['渠道业务员'];

          return { account, name, phone, roles };
        }).filter((item) => item.account && item.name);

        if (parsedList.length === 0) {
          setBatchError('未能解析到包含【账号】与【姓名】的有效行！');
          return;
        }

        setBatchParsedData(parsedList);
        setBatchStep(2);
        showToast(`已成功读取 ${parsedList.length} 条员工数据，请核对后确认导入！`, 'info');
      } catch (err) {
        setBatchError('解析 Excel 文件失败，请确认文件格式为标准 .xlsx / .xls / .csv！');
      }
    };
    reader.readAsBinaryString(file);
  };

  // 确认批量导入
  const handleConfirmBatchImport = () => {
    if (batchParsedData.length === 0) return;
    const res = batchAddUsers(batchParsedData);
    if (res.success) {
      showToast(res.message, 'success');
      setIsBatchModalOpen(false);
    } else {
      setBatchError(res.message);
    }
  };

  // ─── 导出用户列表 Excel ───
  const handleExportUsersExcel = () => {
    if (filteredUsers.length === 0) {
      showToast('当前筛选结果为空，无可导出的员工数据！', 'error');
      return;
    }

    const exportRows = filteredUsers.map((u, idx) => ({
      序号: idx + 1,
      登录账号: u.account,
      姓名: u.name,
      手机号: u.phone,
      绑定角色: u.roles.join(' / '),
      状态: u.status,
      创建时间: u.createdAt,
      操作时间: u.updatedAt,
      操作人: u.operator,
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '用户列表');
    XLSX.writeFile(wb, `系统用户管理列表_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast(`已成功导出 ${filteredUsers.length} 位员工的数据！`, 'success');
  };

  // ─── 权限查看弹窗 ───
  const [viewPermUser, setViewPermUser] = useState<UserItem | null>(null);
  const [viewPermSearchKeyword, setViewPermSearchKeyword] = useState('');
  const [viewPermOnlyGranted, setViewPermOnlyGranted] = useState(true);

  // 全量三合一模块
  const allUnifiedModules = useMemo(() => getUnifiedPermissionModules(), []);

  const openViewPermModal = (user: UserItem) => {
    setViewPermUser(user);
    setViewPermSearchKeyword('');
    setViewPermOnlyGranted(true);
  };

  const userEffectivePermData = useMemo(() => {
    if (!viewPermUser) return null;
    return getUserEffectivePermissions(viewPermUser.account);
  }, [viewPermUser, getUserEffectivePermissions]);

  return {
    // 列表与筛选
    users,
    roles,
    filteredUsers,
    paginatedUsers,
    currentPage,
    pageSize,
    setCurrentPage,
    setPageSize,
    accountFilter,
    setAccountFilter,
    nameFilter,
    setNameFilter,
    roleFilter,
    setRoleFilter,
    statusFilter,
    setStatusFilter,
    createTimeRange,
    setCreateTimeRange,
    updateTimeRange,
    setUpdateTimeRange,
    operatorFilter,
    setOperatorFilter,
    handleResetFilters,
    toastMsg,
    showToast,

    // 单条新增
    isAddModalOpen,
    setIsAddModalOpen,
    addFormAccount,
    setAddFormAccount,
    addFormName,
    setAddFormName,
    addFormPhone,
    setAddFormPhone,
    addFormRoles,
    setAddFormRoles,
    addFormError,
    setAddFormError,
    openAddModal,
    handleSaveAddUser,

    // 编辑
    isEditModalOpen,
    setIsEditModalOpen,
    editingUser,
    editFormName,
    setEditFormName,
    editFormPhone,
    setEditFormPhone,
    editFormRoles,
    setEditFormRoles,
    editFormError,
    setEditFormError,
    openEditModal,
    handleSaveEditUser,

    // 禁用/启用
    statusConfirmUser,
    setStatusConfirmUser,
    handleToggleStatus,
    confirmToggleStatus,

    // 删除
    deleteConfirmUser,
    setDeleteConfirmUser,
    handleDeleteUser,
    confirmDeleteUser,

    // 批量导入
    isBatchModalOpen,
    setIsBatchModalOpen,
    batchStep,
    setBatchStep,
    batchFileName,
    batchParsedData,
    batchError,
    openBatchModal,
    handleDownloadTemplate,
    handleFileUpload,
    handleConfirmBatchImport,

    // 导出 Excel
    handleExportUsersExcel,

    // 权限查看
    viewPermUser,
    setViewPermUser,
    openViewPermModal,
    userEffectivePermData,
    allUnifiedModules,
    viewPermSearchKeyword,
    setViewPermSearchKeyword,
    viewPermOnlyGranted,
    setViewPermOnlyGranted,
  };
}

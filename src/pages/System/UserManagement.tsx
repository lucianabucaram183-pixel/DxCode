import React, { useRef } from 'react';
import { useUserViewModel } from './viewmodels/useUserViewModel';
import DateRangePicker from '../../components/ui/DateRangePicker';
import M3Select from '../../components/ui/M3Select';
import MultiSelect from '../../components/ui/MultiSelect';
import Pagination from '../../components/ui/Pagination';
import {
  Users,
  Plus,
  UploadCloud,
  FileDown,
  Search,
  RotateCcw,
  Edit2,
  Ban,
  CheckCircle2,
  ShieldCheck,
  Trash2,
  X,
  CheckCircle,
  AlertCircle,
  Download,
  FileSpreadsheet,
  Check,
  Layers,
  MousePointerClick,
  TableProperties,
} from 'lucide-react';

export default function UserManagement() {
  const {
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

    // 导出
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
  } = useUserViewModel();

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 角色下拉筛选项
  const roleSelectOptions = React.useMemo(() => {
    return [
      { value: 'ALL', label: '全部绑定角色' },
      ...roles.map((r) => ({ value: r.name, label: r.name })),
    ];
  }, [roles]);

  // 角色多选选项（供新增/编辑员工使用）
  const roleMultiSelectOptions = React.useMemo(() => {
    return roles.map((r) => ({ value: r.name, label: r.name }));
  }, [roles]);

  // 权限查看过滤后的模块列表
  const filteredViewPermModules = React.useMemo(() => {
    if (!userEffectivePermData) return [];
    const isSuper = userEffectivePermData.isSuperAdmin;
    const q = viewPermSearchKeyword.toLowerCase().trim();

    return allUnifiedModules
      .map((mod) => {
        // 过滤子菜单
        const filteredItems = mod.items
          .map((item) => {
            const hasMenuAccess =
              isSuper || userEffectivePermData.menus.has(item.path);

            const grantedButtons = item.buttons.filter(
              (b) => isSuper || userEffectivePermData.buttons.has(b.key)
            );
            const visibleFields = item.fields.filter(
              (f) =>
                isSuper ||
                userEffectivePermData.fields[item.path]?.has(f.key)
            );

            // 如果仅展示已授权，且菜单不可访问且无按钮/字段，则跳过
            if (
              viewPermOnlyGranted &&
              !hasMenuAccess &&
              grantedButtons.length === 0 &&
              visibleFields.length === 0
            ) {
              return null;
            }

            // 搜索关键字匹配
            if (q) {
              const isMatch =
                item.name.toLowerCase().includes(q) ||
                mod.moduleName.toLowerCase().includes(q) ||
                grantedButtons.some((b) => b.name.toLowerCase().includes(q)) ||
                visibleFields.some((f) => f.name.toLowerCase().includes(q));
              if (!isMatch) return null;
            }

            return {
              ...item,
              hasMenuAccess,
              grantedButtons,
              visibleFields,
            };
          })
          .filter(Boolean);

        if (filteredItems.length === 0) return null;

        return {
          ...mod,
          items: filteredItems,
        };
      })
      .filter(Boolean);
  }, [
    allUnifiedModules,
    userEffectivePermData,
    viewPermSearchKeyword,
    viewPermOnlyGranted,
  ]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 animate-in fade-in slide-in-from-top-4 duration-200">
          <div
            className={`flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold ${
              toastMsg.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-200'
                : toastMsg.type === 'info'
                ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/80 dark:border-blue-800 dark:text-blue-200'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200'
            }`}
          >
            {toastMsg.type === 'error' ? (
              <AlertCircle size={16} />
            ) : (
              <CheckCircle size={16} />
            )}
            {toastMsg.text}
          </div>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="p-2 bg-primary-500/10 text-primary-500 rounded-xl">
              <Users size={22} />
            </div>
            用户管理
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 pl-11">
            维护系统登录员工账号、多角色绑定与状态管理；支持 Excel 批量导入导出，新账号初始密码为 123456
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={openBatchModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <UploadCloud size={15} />
            批量新增
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Plus size={15} />
            新增员工
          </button>
          <button
            type="button"
            onClick={handleExportUsersExcel}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <FileDown size={15} />
            导出数据
          </button>
        </div>
      </div>

      {/* Filter Section */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              登录账号
            </label>
            <input
              type="text"
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value)}
              placeholder="请输入登录账号..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              姓名
            </label>
            <input
              type="text"
              value={nameFilter}
              onChange={(e) => setNameFilter(e.target.value)}
              placeholder="请输入员工姓名..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              绑定角色
            </label>
            <M3Select
              value={roleFilter}
              onChange={setRoleFilter}
              options={roleSelectOptions}
              placeholder="选择角色筛选"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              账号状态
            </label>
            <M3Select
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'ALL', label: '全部状态' },
                { value: '启用', label: '启用' },
                { value: '禁用', label: '禁用' },
              ]}
              placeholder="选择状态"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              创建时间
            </label>
            <DateRangePicker
              startDate={createTimeRange[0]}
              endDate={createTimeRange[1]}
              onChange={(start, end) => setCreateTimeRange([start, end])}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              操作时间
            </label>
            <DateRangePicker
              startDate={updateTimeRange[0]}
              endDate={updateTimeRange[1]}
              onChange={(start, end) => setUpdateTimeRange([start, end])}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              操作人
            </label>
            <input
              type="text"
              value={operatorFilter}
              onChange={(e) => setOperatorFilter(e.target.value)}
              placeholder="请输入操作人..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-1 border-t border-slate-100 dark:border-zinc-800 text-xs">
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            重置
          </button>
          <button
            type="button"
            onClick={() => setCurrentPage(1)}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Search size={14} />
            查询
          </button>
        </div>
      </div>

      {/* Users List Table */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3.5 text-center w-14 font-mono whitespace-nowrap">序号</th>
                <th className="p-3.5 font-mono whitespace-nowrap">登录账号</th>
                <th className="p-3.5 whitespace-nowrap">姓名</th>
                <th className="p-3.5 font-mono whitespace-nowrap">手机号</th>
                <th className="p-3.5 whitespace-nowrap">绑定角色</th>
                <th className="p-3.5 text-center whitespace-nowrap">状态</th>
                <th className="p-3.5 font-mono whitespace-nowrap">创建时间</th>
                <th className="p-3.5 font-mono whitespace-nowrap">操作时间</th>
                <th className="p-3.5 whitespace-nowrap">操作人</th>
                <th className="p-3.5 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginatedUsers.length > 0 ? (
                paginatedUsers.map((user, idx) => {
                  const seq = (currentPage - 1) * pageSize + idx + 1;
                  const isSuper = user.account === 'admin';
                  const isEnabled = user.status === '启用';

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors"
                    >
                      <td className="p-3.5 text-center text-slate-400 font-mono">{seq}</td>
                      <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white">
                        {user.account}
                      </td>
                      <td className="p-3.5 font-bold text-slate-800 dark:text-zinc-200">
                        {user.name}
                      </td>
                      <td className="p-3.5 font-mono text-slate-500">{user.phone}</td>
                      <td className="p-3.5">
                        <div className="flex flex-wrap gap-1">
                          {user.roles.map((r) => (
                            <span
                              key={r}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                r === '超级管理员'
                                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/60'
                                  : r === '财务主管'
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/60'
                                  : r === '运营专员'
                                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800/60'
                                  : 'bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800/60'
                              }`}
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-3.5 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                            isEnabled
                              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-400 dark:bg-zinc-800'
                          }`}
                        >
                          {user.status}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono text-slate-400">{user.createdAt}</td>
                      <td className="p-3.5 font-mono text-slate-400">{user.updatedAt}</td>
                      <td className="p-3.5 font-medium">{user.operator || '—'}</td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(user)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-lg font-semibold text-[11px] transition-colors cursor-pointer"
                            title="编辑员工信息"
                          >
                            <Edit2 size={12} />
                            编辑
                          </button>

                          <button
                            type="button"
                            disabled={isSuper}
                            onClick={() => handleToggleStatus(user)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-[11px] transition-colors ${
                              isSuper
                                ? 'bg-slate-100 dark:bg-zinc-800/40 text-slate-300 dark:text-zinc-600 cursor-not-allowed'
                                : isEnabled
                                ? 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 cursor-pointer'
                                : 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 cursor-pointer'
                            }`}
                            title={
                              isSuper
                                ? '超管不可禁用'
                                : isEnabled
                                ? '点击禁用该员工账号'
                                : '点击重新启用该员工账号'
                            }
                          >
                            {isEnabled ? <Ban size={12} /> : <CheckCircle2 size={12} />}
                            {isEnabled ? '禁用' : '启用'}
                          </button>

                          <button
                            type="button"
                            onClick={() => openViewPermModal(user)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-50 hover:bg-primary-100 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 rounded-lg font-semibold text-[11px] transition-colors cursor-pointer"
                            title="查看该员工拥有的全部权限清单"
                          >
                            <ShieldCheck size={12} />
                            权限查看
                          </button>

                          <button
                            type="button"
                            disabled={isSuper}
                            onClick={() => handleDeleteUser(user)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-[11px] transition-colors ${
                              isSuper
                                ? 'bg-slate-100 dark:bg-zinc-800/40 text-slate-300 dark:text-zinc-600 cursor-not-allowed'
                                : 'bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 cursor-pointer'
                            }`}
                            title={isSuper ? '超管账号不可删除' : '删除该员工'}
                          >
                            <Trash2 size={12} />
                            删除
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-slate-400 italic">
                    暂无匹配的员工数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredUsers.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 1: 新增员工 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Users size={18} className="text-primary-500" />
                新增员工
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  <span className="text-rose-500 mr-0.5">*</span>登录账号
                </label>
                <input
                  type="text"
                  value={addFormAccount}
                  onChange={(e) => {
                    setAddFormAccount(e.target.value);
                    setAddFormError('');
                  }}
                  placeholder="例如：zhangsan、cbb_admin..."
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  <span className="text-rose-500 mr-0.5">*</span>姓名
                </label>
                <input
                  type="text"
                  value={addFormName}
                  onChange={(e) => {
                    setAddFormName(e.target.value);
                    setAddFormError('');
                  }}
                  placeholder="例如：张三"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  <span className="text-rose-500 mr-0.5">*</span>手机号
                </label>
                <input
                  type="text"
                  value={addFormPhone}
                  onChange={(e) => {
                    setAddFormPhone(e.target.value);
                    setAddFormError('');
                  }}
                  placeholder="例如：13800000000"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  <span className="text-rose-500 mr-0.5">*</span>绑定角色 (支持多选)
                </label>
                <MultiSelect
                  options={roleMultiSelectOptions}
                  value={addFormRoles}
                  onChange={setAddFormRoles}
                  placeholder="请选择员工绑定的业务角色..."
                  searchable={true}
                />
              </div>

              <div className="p-3 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/40 rounded-2xl text-[11px] text-blue-700 dark:text-blue-300 flex items-start gap-2">
                <AlertCircle size={15} className="text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <strong>初始登录密码提示：</strong>
                  <p>新创建的员工账号默认初始登录密码统一为 <strong className="font-mono text-primary-600 underline">123456</strong>，员工登录后可在个人中心修改。</p>
                </div>
              </div>

              {addFormError && (
                <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 rounded-xl text-[11px] font-bold flex items-center gap-1.5">
                  <AlertCircle size={14} className="shrink-0" />
                  {addFormError}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer transition-colors"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveAddUser}
                className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs cursor-pointer transition-colors"
              >
                确认创建
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 2: 编辑员工 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {isEditModalOpen && editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Edit2 size={18} className="text-primary-500" />
                编辑员工信息 [{editingUser.account}]
              </h3>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  登录账号 (不可修改)
                </label>
                <input
                  type="text"
                  disabled
                  value={editingUser.account}
                  className="w-full px-3.5 py-2 bg-slate-100 dark:bg-zinc-800/60 text-slate-500 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none font-mono cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  <span className="text-rose-500 mr-0.5">*</span>姓名
                </label>
                <input
                  type="text"
                  value={editFormName}
                  onChange={(e) => {
                    setEditFormName(e.target.value);
                    setEditFormError('');
                  }}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  <span className="text-rose-500 mr-0.5">*</span>手机号
                </label>
                <input
                  type="text"
                  value={editFormPhone}
                  onChange={(e) => {
                    setEditFormPhone(e.target.value);
                    setEditFormError('');
                  }}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  <span className="text-rose-500 mr-0.5">*</span>绑定角色 (支持多选)
                </label>
                <MultiSelect
                  options={roleMultiSelectOptions}
                  value={editFormRoles}
                  onChange={setEditFormRoles}
                  placeholder="请选择员工绑定的业务角色..."
                  searchable={true}
                />
              </div>

              {editFormError && (
                <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 rounded-xl text-[11px] font-bold flex items-center gap-1.5">
                  <AlertCircle size={14} className="shrink-0" />
                  {editFormError}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer transition-colors"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveEditUser}
                className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs cursor-pointer transition-colors"
              >
                保存修改
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 3: 禁用员工二次确认 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {statusConfirmUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-sm w-full p-6 space-y-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-amber-50 dark:bg-amber-950/60 text-amber-600 rounded-2xl shrink-0">
                <Ban size={24} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  确认禁用员工账号？
                </h3>
                <p className="text-slate-500 dark:text-zinc-400 mt-0.5">
                  您确定要禁用员工【<strong>{statusConfirmUser.name} ({statusConfirmUser.account})</strong>】吗？
                </p>
              </div>
            </div>

            <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/40 p-3 rounded-xl">
              ⚠️ 禁用后该员工将**立即无法登录多鑫创联管理系统**，后续可随时点击重新启用。
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setStatusConfirmUser(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer transition-colors"
              >
                取消
              </button>
              <button
                type="button"
                onClick={confirmToggleStatus}
                className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold shadow-xs cursor-pointer transition-colors"
              >
                确认禁用
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 4: 批量新增 (Excel 导入与模板下载) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {isBatchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-2xl w-full p-6 space-y-4 text-xs max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-xl">
                  <UploadCloud size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    批量新增员工账号
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    支持导入 Excel 电子表格快速批量建立账号，默认密码均为 123456
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            {batchStep === 1 && (
              <div className="space-y-4 py-2">
                {/* 模板下载说明 */}
                <div className="p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/70 dark:border-zinc-700/60 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileSpreadsheet size={28} className="text-emerald-600" />
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                        标准导入 Excel 模板
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        包含字段：账号、姓名、手机号、角色（多角色使用 / 隔开）
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 rounded-xl font-semibold transition-colors cursor-pointer text-xs"
                  >
                    <Download size={13} />
                    下载模板
                  </button>
                </div>

                {/* 文件上传拖拽区域 */}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 dark:border-zinc-700 hover:border-primary-500 rounded-2xl p-8 text-center cursor-pointer transition-colors bg-slate-50/50 dark:bg-zinc-800/30"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFileUpload(e.target.files[0]);
                      }
                    }}
                  />
                  <div className="flex flex-col items-center gap-2 text-slate-500">
                    <UploadCloud size={36} className="text-primary-500" />
                    <span className="font-bold text-slate-800 dark:text-zinc-200">
                      点击或拖拽 Excel 文件至此处
                    </span>
                    <span className="text-[11px] text-slate-400">
                      支持 .xlsx, .xls, .csv 格式表格文件
                    </span>
                  </div>
                </div>

                {batchError && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/40 text-rose-600 rounded-xl font-bold flex items-center gap-2 text-[11px]">
                    <AlertCircle size={16} className="shrink-0" />
                    {batchError}
                  </div>
                )}
              </div>
            )}

            {batchStep === 2 && (
              <div className="space-y-3 flex-1 overflow-hidden flex flex-col">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    已解析文件：<strong className="text-slate-800 dark:text-zinc-200">{batchFileName}</strong> (共 {batchParsedData.length} 条有效记录)
                  </span>
                  <button
                    type="button"
                    onClick={() => setBatchStep(1)}
                    className="text-primary-600 hover:underline font-semibold"
                  >
                    重新上传
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto border border-slate-200 dark:border-zinc-800 rounded-2xl">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-500 font-semibold border-b border-slate-200 dark:border-zinc-800 sticky top-0">
                      <tr>
                        <th className="p-2.5 text-center w-10">#</th>
                        <th className="p-2.5 font-mono">账号</th>
                        <th className="p-2.5">姓名</th>
                        <th className="p-2.5 font-mono">手机号</th>
                        <th className="p-2.5">绑定角色</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-slate-700 dark:text-zinc-300">
                      {batchParsedData.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="p-2.5 text-center text-slate-400 font-mono">{idx + 1}</td>
                          <td className="p-2.5 font-mono font-bold text-slate-900 dark:text-white">
                            {row.account}
                          </td>
                          <td className="p-2.5 font-medium">{row.name}</td>
                          <td className="p-2.5 font-mono text-slate-500">{row.phone}</td>
                          <td className="p-2.5">
                            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-[10px] font-semibold">
                              {row.roles.join(' / ')}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer transition-colors"
              >
                取消
              </button>
              {batchStep === 2 && (
                <button
                  type="button"
                  onClick={handleConfirmBatchImport}
                  className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs cursor-pointer transition-colors flex items-center gap-1.5"
                >
                  <Check size={14} />
                  确认批量导入
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 5: 员工权限综合查看 (一体化三合一：纯中文展示，与角色配置完全一致) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {viewPermUser && userEffectivePermData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-4xl w-full p-6 space-y-4 text-xs max-h-[92vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-primary-500/10 text-primary-600 rounded-xl">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      员工权限查看【{viewPermUser.name}】
                    </h3>
                    <span className="font-mono text-slate-400">({viewPermUser.account})</span>
                    {userEffectivePermData.isSuperAdmin && (
                      <span className="px-2 py-0.5 bg-amber-50 text-amber-600 border border-amber-200 rounded-full font-bold text-[10px]">
                        超级管理员全量特权
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    绑定角色：<strong>{viewPermUser.roles.join(', ') || '未绑定角色'}</strong>；展示合并（取并集）后的完整菜单、功能按钮与数据字段权限
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewPermUser(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            {/* Quick Stats & Controls Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-zinc-800/40 p-3 rounded-2xl border border-slate-200/60 dark:border-zinc-700/50">
              <div className="relative flex-1 max-w-sm">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={viewPermSearchKeyword}
                  onChange={(e) => setViewPermSearchKeyword(e.target.value)}
                  placeholder="搜索菜单名称、按钮或字段..."
                  className="w-full pl-8.5 pr-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
                />
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-zinc-300 pr-2 border-r border-slate-200 dark:border-zinc-700">
                  <span className="px-2 py-0.5 bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300 rounded-lg">
                    {userEffectivePermData.menus.size} 个可访问菜单
                  </span>
                  <span className="px-2 py-0.5 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 rounded-lg">
                    {userEffectivePermData.buttons.size} 项操作按钮
                  </span>
                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 rounded-lg">
                    {(Object.values(userEffectivePermData.fields) as Set<string>[]).reduce(
                      (sum, set) => sum + (set?.size || 0),
                      0
                    )} 个数据字段
                  </span>
                </div>

                <div className="flex items-center gap-1.5 bg-white dark:bg-zinc-900 p-1 rounded-xl border border-slate-200 dark:border-zinc-700">
                  <button
                    type="button"
                    onClick={() => setViewPermOnlyGranted(true)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      viewPermOnlyGranted
                        ? 'bg-primary-500 text-white'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    仅显示已授权
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewPermOnlyGranted(false)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      !viewPermOnlyGranted
                        ? 'bg-primary-500 text-white'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    显示全部功能
                  </button>
                </div>
              </div>
            </div>

            {/* Permissions Tree View Area */}
            <div className="flex-1 overflow-y-auto border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 space-y-4 custom-scrollbar">
              {filteredViewPermModules.length > 0 ? (
                filteredViewPermModules.map((mod: any) => (
                  <div
                    key={mod.moduleName}
                    className="bg-white dark:bg-zinc-800/50 rounded-2xl border border-slate-200/90 dark:border-zinc-700 shadow-2xs overflow-hidden"
                  >
                    {/* 一级模块 Header */}
                    <div className="bg-slate-50/90 dark:bg-zinc-800 px-4 py-3 border-b border-slate-200/70 dark:border-zinc-700 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white text-sm">
                          {mod.moduleName}
                        </span>
                        <span className="text-[11px] text-slate-400 font-normal">
                          (包含 {mod.items.length} 个页面菜单)
                        </span>
                      </div>
                    </div>

                    {/* 页面菜单列表 */}
                    <div className="p-4 space-y-3 bg-slate-50/40 dark:bg-zinc-900/30">
                      {mod.items.map((item: any) => (
                        <div
                          key={item.path}
                          className="bg-white dark:bg-zinc-800/80 rounded-2xl p-4 border border-slate-200/80 dark:border-zinc-700 shadow-2xs space-y-3"
                        >
                          {/* 子菜单标题与访问状态 */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-zinc-100 text-xs">
                              {item.hasMenuAccess ? (
                                <CheckCircle size={15} className="text-emerald-500" />
                              ) : (
                                <AlertCircle size={15} className="text-slate-300" />
                              )}
                              <span className="text-[13px]">{item.name}</span>
                            </div>

                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                item.hasMenuAccess
                                  ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300'
                                  : 'bg-slate-100 text-slate-400 dark:bg-zinc-800'
                              }`}
                            >
                              {item.hasMenuAccess ? '菜单已授权访问' : '无菜单访问权限'}
                            </span>
                          </div>

                          {/* 1. 操作功能按钮权限 */}
                          {item.buttons && item.buttons.length > 0 && (
                            <div className="pt-2 border-t border-slate-100 dark:border-zinc-700/60 space-y-2">
                              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-zinc-300">
                                <MousePointerClick size={13} className="text-blue-500" />
                                <span>
                                  已获授权操作按钮 ({item.grantedButtons.length}/
                                  {item.buttons.length})：
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {item.grantedButtons.length > 0 ? (
                                  item.grantedButtons.map((btn: any) => (
                                    <span
                                      key={btn.key}
                                      className="px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/80 text-[11px] font-medium flex items-center gap-1"
                                    >
                                      <Check size={12} className="text-blue-600" />
                                      {btn.name}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-[11px] text-slate-400 italic">
                                    暂无已授权操作按钮
                                  </span>
                                )}
                              </div>
                            </div>
                          )}

                          {/* 2. 可见数据列字段权限 */}
                          {item.fields && item.fields.length > 0 && (
                            <div className="pt-2 border-t border-slate-100 dark:border-zinc-700/60 space-y-2">
                              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-zinc-300">
                                <TableProperties size={13} className="text-emerald-500" />
                                <span>
                                  已获授权可见字段 ({item.visibleFields.length}/
                                  {item.fields.length})：
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {item.visibleFields.length > 0 ? (
                                  item.visibleFields.map((field: any) => (
                                    <span
                                      key={field.key}
                                      className="px-2 py-0.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80 text-[11px] font-medium flex items-center gap-1"
                                    >
                                      <Check size={12} className="text-emerald-600" />
                                      {field.name}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-[11px] text-slate-400 italic">
                                    暂无可展示的数据字段
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-12 text-center text-slate-400 italic">
                  未搜索到符合条件的权限配置
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setViewPermUser(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer transition-colors"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 6: 删除员工二次确认 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {deleteConfirmUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-sm w-full p-6 space-y-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-50 dark:bg-rose-950/60 text-rose-600 rounded-2xl shrink-0">
                <AlertCircle size={24} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  确认删除员工账号？
                </h3>
                <p className="text-slate-500 dark:text-zinc-400 mt-0.5">
                  您确定要彻底删除员工【<strong>{deleteConfirmUser.name} ({deleteConfirmUser.account})</strong>】吗？
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmUser(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer transition-colors"
              >
                取消
              </button>
              <button
                type="button"
                onClick={confirmDeleteUser}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold shadow-xs cursor-pointer transition-colors"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

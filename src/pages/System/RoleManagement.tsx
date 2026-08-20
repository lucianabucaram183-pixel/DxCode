import React from 'react';
import { useRoleViewModel } from './viewmodels/useRoleViewModel';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import {
  ShieldCheck,
  Plus,
  Search,
  RotateCcw,
  Users,
  Edit2,
  KeyRound,
  Trash2,
  X,
  CheckCircle,
  AlertCircle,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronRight,
  MousePointerClick,
  TableProperties,
  Layers,
  Sparkles,
  Lock,
  EyeOff,
} from 'lucide-react';

export default function RoleManagement() {
  const {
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
  } = useRoleViewModel();

  // 关联用户弹窗内部搜索
  const [userSearchText, setUserSearchText] = React.useState('');

  const filteredUsersForBind = React.useMemo(() => {
    if (!userSearchText.trim()) return users;
    const q = userSearchText.toLowerCase().trim();
    return users.filter(
      (u) =>
        u.account.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        u.phone.includes(q)
    );
  }, [users, userSearchText]);

  const totalSelectedFieldsCount = React.useMemo(() => {
    return (Object.values(selectedFieldKeysMap) as Set<string>[]).reduce(
      (sum, set) => sum + (set?.size || 0),
      0
    );
  }, [selectedFieldKeysMap]);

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
              <ShieldCheck size={22} />
            </div>
            角色配置
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 pl-11">
            定义系统业务角色，在一个菜单下集中配置操作功能按钮与数据列字段权限，并支持批量关联员工
          </p>
        </div>

        <button
          type="button"
          onClick={openAddRoleModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus size={15} />
          新增角色
        </button>
      </div>

      {/* Filter Section */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              角色名称
            </label>
            <input
              type="text"
              value={roleNameFilter}
              onChange={(e) => setRoleNameFilter(e.target.value)}
              placeholder="请输入角色名称关键字..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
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
              placeholder="请输入操作人账号/姓名..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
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

      {/* Roles List Table */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3.5 text-center w-14 font-mono whitespace-nowrap">序号</th>
                <th className="p-3.5 whitespace-nowrap">角色名称</th>
                <th className="p-3.5 text-center whitespace-nowrap">关联用户数</th>
                <th className="p-3.5 font-mono whitespace-nowrap">创建时间</th>
                <th className="p-3.5 font-mono whitespace-nowrap">操作时间</th>
                <th className="p-3.5 whitespace-nowrap">操作人</th>
                <th className="p-3.5 whitespace-nowrap min-w-[200px]">备注</th>
                <th className="p-3.5 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginatedRoles.length > 0 ? (
                paginatedRoles.map((role, idx) => {
                  const seq = (currentPage - 1) * pageSize + idx + 1;
                  const isSuper = role.name === '超级管理员';

                  return (
                    <tr
                      key={role.id}
                      className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors"
                    >
                      <td className="p-3.5 text-center text-slate-400 font-mono">{seq}</td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {role.name}
                          </span>
                          {isSuper && (
                            <span className="px-2 py-0.5 bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60 rounded-full font-bold text-[10px]">
                              内置超管
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5 text-center">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full font-mono font-bold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 text-[11px]">
                          {users.filter((u) => u.roles.includes(role.name)).length} 人
                        </span>
                      </td>
                      <td className="p-3.5 font-mono text-slate-400">{role.createdAt}</td>
                      <td className="p-3.5 font-mono text-slate-400">{role.updatedAt}</td>
                      <td className="p-3.5 font-medium">{role.operator || '—'}</td>
                      <td className="p-3.5 text-slate-500 dark:text-zinc-400">
                        {role.remark || '—'}
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openBindUsersModal(role)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-lg font-semibold text-[11px] transition-colors cursor-pointer"
                            title="关联绑定员工"
                          >
                            <Users size={12} />
                            关联用户
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditRoleModal(role)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-lg font-semibold text-[11px] transition-colors cursor-pointer"
                            title="编辑角色信息"
                          >
                            <Edit2 size={12} />
                            编辑
                          </button>
                          <button
                            type="button"
                            onClick={() => openPermissionModal(role)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-50 hover:bg-primary-100 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 rounded-lg font-semibold text-[11px] transition-colors cursor-pointer"
                            title="一体化配置菜单、按钮与字段权限"
                          >
                            <KeyRound size={12} />
                            配置权限
                          </button>
                          <button
                            type="button"
                            disabled={isSuper}
                            onClick={() => handleDeleteRole(role)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-[11px] transition-colors ${
                              isSuper
                                ? 'bg-slate-100 dark:bg-zinc-800/40 text-slate-300 dark:text-zinc-600 cursor-not-allowed'
                                : 'bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 cursor-pointer'
                            }`}
                            title={isSuper ? '内置超管不可删除' : '删除此角色'}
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
                  <td colSpan={8} className="p-12 text-center text-slate-400 italic">
                    暂无匹配的角色数据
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
            totalItems={filteredRoles.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 1: 新增 / 编辑 角色 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {isRoleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck size={18} className="text-primary-500" />
                {editingRole ? '编辑角色' : '新增角色'}
              </h3>
              <button
                type="button"
                onClick={() => setIsRoleModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  <span className="text-rose-500 mr-0.5">*</span>角色名称
                </label>
                <input
                  type="text"
                  value={roleFormName}
                  onChange={(e) => {
                    setRoleFormName(e.target.value);
                    setRoleFormError('');
                  }}
                  placeholder="例如：结算对账专员、区域运营经理..."
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  备注说明
                </label>
                <textarea
                  rows={3}
                  value={roleFormRemark}
                  onChange={(e) => setRoleFormRemark(e.target.value)}
                  placeholder="请输入角色的职责范围、配置说明等（选填）..."
                  className="w-full p-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
                />
              </div>

              {roleFormError && (
                <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 rounded-xl text-[11px] font-bold flex items-center gap-1.5">
                  <AlertCircle size={14} className="shrink-0" />
                  {roleFormError}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsRoleModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer transition-colors"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveRole}
                className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs cursor-pointer transition-colors"
              >
                确认保存
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 2: 角色关联员工用户 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {bindUsersModalRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-xl w-full p-6 space-y-4 text-xs max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-lg">
                  <Users size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    为角色【{bindUsersModalRole.name}】关联员工
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    勾选后员工将即刻获得该角色的全部授权，支持多角色绑定
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBindUsersModalRole(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            {/* 搜索框 */}
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={userSearchText}
                onChange={(e) => setUserSearchText(e.target.value)}
                placeholder="搜索账号、姓名、手机号..."
                className="w-full pl-8.5 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
              />
            </div>

            {/* 用户复选列表 */}
            <div className="flex-1 overflow-y-auto border border-slate-200 dark:border-zinc-800 rounded-2xl divide-y divide-slate-100 dark:divide-zinc-800/60 p-2 space-y-1">
              {filteredUsersForBind.length > 0 ? (
                filteredUsersForBind.map((u) => {
                  const isChecked = selectedUserIdsForBind.includes(u.id);

                  return (
                    <div
                      key={u.id}
                      onClick={() => toggleUserBindSelection(u.id)}
                      className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors ${
                        isChecked
                          ? 'bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                          : 'hover:bg-slate-50 dark:hover:bg-zinc-800/40 text-slate-700 dark:text-zinc-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="text-primary-500">
                          {isChecked ? (
                            <CheckSquare size={16} className="text-primary-600" />
                          ) : (
                            <Square size={16} className="text-slate-300 dark:text-zinc-600" />
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <span>{u.name}</span>
                            <span className="font-mono text-slate-400 font-normal text-[11px]">
                              ({u.account})
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                            <span>{u.phone}</span>
                            <span>·</span>
                            <span>已绑: {u.roles.join(', ') || '未绑定'}</span>
                          </div>
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.status === '启用'
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-400 dark:bg-zinc-800'
                        }`}
                      >
                        {u.status}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="p-8 text-center text-slate-400 italic">未搜索到相关员工</div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-zinc-800">
              <span className="text-slate-500 text-[11px]">
                已选 <strong>{selectedUserIdsForBind.length}</strong> 位员工
              </span>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setBindUsersModalRole(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleSaveBindUsers}
                  className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs cursor-pointer transition-colors"
                >
                  保存关联
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 3: 角色权限配置 (一体化三合一：一个菜单下同时配置操作按钮与数据字段) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {permModalRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-5xl w-full p-6 space-y-4 text-xs max-h-[92vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-primary-500/10 text-primary-600 rounded-xl">
                  <KeyRound size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      配置角色权限【{permModalRole.name}】
                    </h3>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    在每个菜单下直接配置功能操作按钮与数据列字段权限；支持模块级和页面级一键快捷全选
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPermModalRole(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            {/* Quick Stats & Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-zinc-800/40 p-3 rounded-2xl border border-slate-200/60 dark:border-zinc-700/50">
              {/* 搜索框 */}
              <div className="relative flex-1 max-w-md">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={permSearchKeyword}
                  onChange={(e) => setPermSearchKeyword(e.target.value)}
                  placeholder="搜索菜单名称、操作功能按钮、数据列字段..."
                  className="w-full pl-8.5 pr-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
                />
              </div>

              {/* 统计指标与快捷全局动作 */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-zinc-300 pr-2 border-r border-slate-200 dark:border-zinc-700">
                  <span className="px-2 py-0.5 bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300 rounded-lg">
                    {selectedMenuPaths.size} 个菜单
                  </span>
                  <span className="px-2 py-0.5 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 rounded-lg">
                    {selectedButtonKeys.size} 项按钮
                  </span>
                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 rounded-lg">
                    {totalSelectedFieldsCount} 个字段
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleSelectAllGlobal}
                  className="px-3 py-1.5 bg-primary-50 hover:bg-primary-100 text-primary-700 dark:bg-primary-950/80 dark:text-primary-300 rounded-xl font-bold transition-colors cursor-pointer text-[11px] flex items-center gap-1"
                >
                  <Sparkles size={13} />
                  全选系统全部权限
                </button>
                <button
                  type="button"
                  onClick={handleDeselectAllGlobal}
                  className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl font-semibold transition-colors cursor-pointer text-[11px]"
                >
                  清空全部
                </button>
                <button
                  type="button"
                  onClick={() => toggleAllModulesExpand(expandedModuleNames.size < filteredUnifiedModules.length)}
                  className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl font-semibold transition-colors cursor-pointer text-[11px]"
                >
                  {expandedModuleNames.size < filteredUnifiedModules.length ? '全部展开' : '全部收起'}
                </button>
              </div>
            </div>

            {/* Permissions Content Area: 一体化三合一模块卡片列表 */}
            <div className="flex-1 overflow-y-auto border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 space-y-4 custom-scrollbar">
              {filteredUnifiedModules.length > 0 ? (
                filteredUnifiedModules.map((mod) => {
                  const isExpanded = expandedModuleNames.has(mod.moduleName);
                  const isModMenuChecked = selectedMenuPaths.has(mod.modulePath);

                  // 统计本模块下的选中状态
                  const totalModItems = mod.items.length;
                  const checkedModItems = mod.items.filter((it) =>
                    selectedMenuPaths.has(it.path)
                  ).length;
                  const allModBtns = mod.items.flatMap((it) => it.buttons);
                  const checkedModBtns = allModBtns.filter((b) =>
                    selectedButtonKeys.has(b.key)
                  ).length;
                  const allModFields = mod.items.flatMap((it) => it.fields);
                  const checkedModFields = mod.items.reduce((sum, it) => {
                    const pageFields = selectedFieldKeysMap[it.path] || new Set();
                    return (
                      sum + it.fields.filter((f) => pageFields.has(f.key)).length
                    );
                  }, 0);

                  const isModAllSelected =
                    isModMenuChecked &&
                    checkedModItems === totalModItems &&
                    checkedModBtns === allModBtns.length &&
                    checkedModFields === allModFields.length;

                  return (
                    <div
                      key={mod.moduleName}
                      className="bg-white dark:bg-zinc-800/50 rounded-2xl border border-slate-200/90 dark:border-zinc-700 shadow-2xs overflow-hidden"
                    >
                      {/* 一级模块 Header */}
                      <div className="bg-slate-50/90 dark:bg-zinc-800 px-4 py-3.5 border-b border-slate-200/70 dark:border-zinc-700 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => toggleModuleExpand(mod.moduleName)}
                            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 rounded-lg hover:bg-slate-200/60 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronDown size={16} />
                            ) : (
                              <ChevronRight size={16} />
                            )}
                          </button>

                          <div
                            onClick={() => toggleModuleMenuSelection(mod)}
                            className="flex items-center gap-2 font-bold text-slate-900 dark:text-white cursor-pointer select-none text-sm"
                          >
                            <div className="text-primary-500">
                              {isModMenuChecked ? (
                                <CheckSquare size={17} className="text-primary-600" />
                              ) : (
                                <Square size={17} className="text-slate-300 dark:text-zinc-600" />
                              )}
                            </div>
                            <span>{mod.moduleName}</span>
                          </div>

                          <div className="flex items-center gap-2 text-[11px] text-slate-400 font-normal ml-2">
                            <span>已选 {checkedModItems}/{totalModItems} 个菜单</span>
                            {allModBtns.length > 0 && (
                              <span>· 按钮 {checkedModBtns}/{allModBtns.length}</span>
                            )}
                            {allModFields.length > 0 && (
                              <span>· 字段 {checkedModFields}/{allModFields.length}</span>
                            )}
                          </div>
                        </div>

                        {/* 模块级快捷全选按钮 */}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleModuleAll(mod)}
                            className={`px-3 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer border ${
                              isModAllSelected
                                ? 'bg-primary-500 text-white border-primary-600 shadow-2xs'
                                : 'bg-white dark:bg-zinc-900 text-primary-600 dark:text-primary-400 border-primary-200 dark:border-primary-800 hover:bg-primary-50'
                            }`}
                          >
                            {isModAllSelected ? '取消全选本模块' : '全选本模块'}
                          </button>
                        </div>
                      </div>

                      {/* 展开内容：子菜单卡片列表 */}
                      {isExpanded && (
                        <div className="p-4 space-y-3.5 bg-slate-50/40 dark:bg-zinc-900/30">
                          {mod.items.map((item) => {
                            const isItemChecked = selectedMenuPaths.has(item.path);

                            // 操作按钮统计
                            const checkedBtnCount = item.buttons.filter((b) =>
                              selectedButtonKeys.has(b.key)
                            ).length;
                            const isAllBtnsChecked =
                              item.buttons.length > 0 &&
                              checkedBtnCount === item.buttons.length;

                            // 数据字段统计
                            const pageFieldsSet =
                              selectedFieldKeysMap[item.path] || new Set();
                            const pageMaskedSet =
                              selectedMaskedFieldsMap[item.path] || new Set();
                            const checkedFieldCount = item.fields.filter((f) =>
                              pageFieldsSet.has(f.key)
                            ).length;
                            const isAllFieldsChecked =
                              item.fields.length > 0 &&
                              checkedFieldCount === item.fields.length;

                            return (
                              <div
                                key={item.path}
                                className="bg-white dark:bg-zinc-800/80 rounded-2xl p-4 border border-slate-200/80 dark:border-zinc-700 shadow-2xs space-y-3"
                              >
                                {/* 子菜单 Header */}
                                <div className="flex items-center justify-between">
                                  <div
                                    onClick={() =>
                                      toggleMenuSelection(item.path, mod.modulePath)
                                    }
                                    className="flex items-center gap-2 cursor-pointer select-none font-bold text-slate-800 dark:text-zinc-100 text-xs"
                                  >
                                    <div className="text-primary-500">
                                      {isItemChecked ? (
                                        <CheckSquare
                                          size={15}
                                          className="text-primary-600"
                                        />
                                      ) : (
                                        <Square
                                          size={15}
                                          className="text-slate-300 dark:text-zinc-600"
                                        />
                                      )}
                                    </div>
                                    <span className="text-[13px]">{item.name}</span>
                                    <span className="text-[10px] text-slate-400 font-normal ml-1">
                                      (菜单访问权限)
                                    </span>
                                  </div>

                                  {/* 页面级快捷全选按钮 */}
                                  <div className="flex items-center gap-2">
                                    {item.buttons.length > 0 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          togglePageAllButtons(item, mod.modulePath)
                                        }
                                        className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer border ${
                                          isAllBtnsChecked
                                            ? 'bg-blue-500 text-white border-blue-600'
                                            : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 hover:bg-blue-100'
                                        }`}
                                      >
                                        {isAllBtnsChecked ? '取消全选按钮' : '全选操作按钮'}
                                      </button>
                                    )}

                                    {item.fields.length > 0 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          togglePageAllFields(item, mod.modulePath)
                                        }
                                        className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer border ${
                                          isAllFieldsChecked
                                            ? 'bg-emerald-600 text-white border-emerald-700'
                                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 hover:bg-emerald-100'
                                        }`}
                                      >
                                        {isAllFieldsChecked ? '取消全选字段' : '全选数据字段'}
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {/* ──────── 1. 功能操作按钮权限区域 ──────── */}
                                {item.buttons.length > 0 && (
                                  <div className="pt-2 border-t border-slate-100 dark:border-zinc-700/60 space-y-2">
                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-zinc-300">
                                      <MousePointerClick
                                        size={13}
                                        className="text-blue-500"
                                      />
                                      <span>
                                        功能操作按钮权限（已选 {checkedBtnCount}/
                                        {item.buttons.length}）
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                                      {item.buttons.map((btn) => {
                                        const isBtnChecked = selectedButtonKeys.has(
                                          btn.key
                                        );

                                        return (
                                          <div
                                            key={btn.key}
                                            onClick={() =>
                                              toggleButtonSelection(
                                                btn.key,
                                                item.path,
                                                mod.modulePath
                                              )
                                            }
                                            className={`flex items-center gap-2 p-2 rounded-xl cursor-pointer transition-colors text-[11px] ${
                                              isBtnChecked
                                                ? 'bg-blue-50/80 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 border border-blue-200/80 dark:border-blue-800/80'
                                                : 'bg-slate-50 dark:bg-zinc-800/60 hover:bg-slate-100 text-slate-600 dark:text-zinc-300 border border-transparent'
                                            }`}
                                          >
                                            {isBtnChecked ? (
                                              <CheckSquare
                                                size={14}
                                                className="text-blue-600 shrink-0"
                                              />
                                            ) : (
                                              <Square
                                                size={14}
                                                className="text-slate-300 dark:text-zinc-600 shrink-0"
                                              />
                                            )}
                                            <span className="font-medium truncate">
                                              {btn.name}
                                            </span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}

                                {/* ──────── 2. 列表数据字段权限区域 ──────── */}
                                {item.fields.length > 0 && (
                                  <div className="pt-2 border-t border-slate-100 dark:border-zinc-700/60 space-y-2">
                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-zinc-300">
                                      <TableProperties
                                        size={13}
                                        className="text-emerald-500"
                                      />
                                      <span>
                                        列表数据列字段权限（已选 {checkedFieldCount}/
                                        {item.fields.length}）
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                                      {item.fields.map((field) => {
                                        const isFieldChecked = pageFieldsSet.has(field.key);
                                        const isFieldMasked = pageMaskedSet.has(field.key);

                                        return (
                                          <div
                                            key={field.key}
                                            onClick={() =>
                                              toggleFieldSelection(
                                                item.path,
                                                field.key,
                                                mod.modulePath
                                              )
                                            }
                                            className={`flex items-center justify-between p-1.5 rounded-xl cursor-pointer transition-colors text-[11px] ${
                                              isFieldChecked
                                                ? 'bg-emerald-50/80 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-200/80 dark:border-emerald-800/80'
                                                : 'bg-slate-50 dark:bg-zinc-800/60 hover:bg-slate-100 text-slate-600 dark:text-zinc-300 border border-transparent'
                                            }`}
                                          >
                                            <div className="flex items-center gap-2 truncate">
                                              {isFieldChecked ? (
                                                <CheckSquare
                                                  size={13}
                                                  className="text-emerald-600 shrink-0"
                                                />
                                              ) : (
                                                <Square
                                                  size={13}
                                                  className="text-slate-300 dark:text-zinc-600 shrink-0"
                                                />
                                              )}
                                              <span className="font-medium truncate">
                                                {field.name}
                                              </span>
                                            </div>
                                            {isFieldMasked && (
                                              <span className="shrink-0 px-1.5 py-0.2 bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 rounded text-[9px] font-bold flex items-center gap-0.5">
                                                <Lock size={8} />
                                                已脱敏
                                              </span>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}

                                {/* ──────── 3. 数据列脱敏保护配置（快捷多选） ──────── */}
                                {item.fields.length > 0 && (
                                  <div className="pt-2.5 border-t border-slate-100 dark:border-zinc-700/60 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                                        <Lock size={13} className="text-amber-500" />
                                        <span>
                                          数据列脱敏保护配置（快捷多选，已选 {pageMaskedSet.size} 项）
                                        </span>
                                      </div>
                                      {pageMaskedSet.size > 0 && (
                                        <button
                                          type="button"
                                          onClick={() => clearPageMaskedFields(item.path)}
                                          className="text-[10px] text-amber-600 hover:text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                                        >
                                          清空本页脱敏
                                        </button>
                                      )}
                                    </div>
                                    <div className="p-2.5 bg-amber-50/40 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 rounded-xl space-y-2">
                                      <div className="text-[10px] text-slate-500 dark:text-zinc-400">
                                        点击快速选择该页面需对本角色脱敏的敏感字段（如卡号、手机号、结算账号等），选择后在该角色下查看和导出时均自动脱敏掩码：
                                      </div>
                                      <div className="flex flex-wrap gap-1.5">
                                        {item.fields.map((field) => {
                                          const isMasked = pageMaskedSet.has(field.key);
                                          return (
                                            <button
                                              key={field.key}
                                              type="button"
                                              onClick={() => togglePageMaskedField(item.path, field.key)}
                                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-medium transition-all cursor-pointer border ${
                                                isMasked
                                                  ? 'bg-amber-500 text-white border-amber-600 shadow-2xs font-semibold'
                                                  : 'bg-white dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:border-amber-300 dark:hover:border-amber-700'
                                              }`}
                                            >
                                              <Lock size={10} className={isMasked ? 'text-white' : 'text-slate-400'} />
                                              <span>{field.name}</span>
                                              {isMasked && <span className="ml-0.5 text-amber-200 font-bold hover:text-white">×</span>}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="p-12 text-center text-slate-400 italic">
                  未搜索到与“{permSearchKeyword}”相关的菜单、按钮或字段权限
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-zinc-800">
              <span className="text-slate-400 text-[11px]">
                修改角色权限将即刻同步至所有绑定该角色的在线员工账号
              </span>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setPermModalRole(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleSavePermissions}
                  className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs cursor-pointer transition-colors"
                >
                  保存权限配置
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 4: 删除角色二次确认 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {deleteTargetRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-sm w-full p-6 space-y-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-50 dark:bg-rose-950/60 text-rose-600 rounded-2xl shrink-0">
                <AlertCircle size={24} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  确认删除角色？
                </h3>
                <p className="text-slate-500 dark:text-zinc-400 mt-0.5">
                  您确定要删除角色【<strong>{deleteTargetRole.name}</strong>】吗？
                </p>
              </div>
            </div>

            <p className="text-[11px] text-rose-600 dark:text-rose-400 bg-rose-50/60 dark:bg-rose-950/40 p-3 rounded-xl">
              ⚠️ 提示：删除角色后，已绑定该角色的员工将同步失去该角色的权限关联。
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTargetRole(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer transition-colors"
              >
                取消
              </button>
              <button
                type="button"
                onClick={confirmDeleteRole}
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

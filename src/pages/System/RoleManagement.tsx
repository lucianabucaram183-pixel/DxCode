import React from 'react';
import { useRoleViewModel } from './viewmodels/useRoleViewModel';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import { menuItems } from '../../constants/menu';
import { PAGE_PERMISSION_CONFIGS } from '../../constants/permissions';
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
  Layers,
  MousePointerClick,
  TableProperties,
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
            定义系统业务角色，配置菜单路由、功能操作按钮与表格数据字段的三维权限，并支持批量关联员工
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
                            title="配置三维权限"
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
      {/* MODAL 3: 角色权限配置 (菜单 / 按钮 / 字段 三维权限树) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {permModalRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-4xl w-full p-6 space-y-4 text-xs max-h-[90vh] flex flex-col">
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
                    <span className="font-mono text-slate-400 font-bold">
                      #{permModalRole.id}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    请勾选该角色所拥有的菜单路由、功能操作按钮（排除查询重置）以及列表数据字段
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

            {/* Tab Switching & Quick Select Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
              <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-zinc-800 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setPermActiveTab('menus')}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold transition-all cursor-pointer ${
                    permActiveTab === 'menus'
                      ? 'bg-white dark:bg-zinc-900 text-primary-600 shadow-xs'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800'
                  }`}
                >
                  <Layers size={14} />
                  菜单权限 ({selectedMenuPaths.size})
                </button>
                <button
                  type="button"
                  onClick={() => setPermActiveTab('buttons')}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold transition-all cursor-pointer ${
                    permActiveTab === 'buttons'
                      ? 'bg-white dark:bg-zinc-900 text-primary-600 shadow-xs'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800'
                  }`}
                >
                  <MousePointerClick size={14} />
                  功能按钮权限 ({selectedButtonKeys.size})
                </button>
                <button
                  type="button"
                  onClick={() => setPermActiveTab('fields')}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold transition-all cursor-pointer ${
                    permActiveTab === 'fields'
                      ? 'bg-white dark:bg-zinc-900 text-primary-600 shadow-xs'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800'
                  }`}
                >
                  <TableProperties size={14} />
                  数据字段权限 (
                  {(Object.values(selectedFieldKeysMap) as Set<string>[]).reduce((s, set) => s + (set?.size || 0), 0)}
                  )
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAllInTab}
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 rounded-xl font-semibold transition-colors cursor-pointer text-[11px]"
                >
                  一键全选
                </button>
                <button
                  type="button"
                  onClick={handleDeselectAllInTab}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-xl font-semibold transition-colors cursor-pointer text-[11px]"
                >
                  清空选择
                </button>
              </div>
            </div>

            {/* Permissions Content Area */}
            <div className="flex-1 overflow-y-auto border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 space-y-4">
              {/* TAB 1: 菜单权限 */}
              {permActiveTab === 'menus' && (
                <div className="space-y-4">
                  {menuItems.map((mod) => {
                    const hasSubs = mod.children && mod.children.length > 0;
                    const allChildPaths = hasSubs
                      ? mod.children!.map((c) => c.path)
                      : [];
                    const isModChecked = selectedMenuPaths.has(mod.path);
                    const checkedChildCount = allChildPaths.filter((p) =>
                      selectedMenuPaths.has(p)
                    ).length;
                    const isModIndeterminate =
                      !isModChecked &&
                      checkedChildCount > 0 &&
                      checkedChildCount < allChildPaths.length;

                    return (
                      <div
                        key={mod.path}
                        className="bg-slate-50 dark:bg-zinc-800/40 rounded-2xl p-4 border border-slate-200/70 dark:border-zinc-700/60 space-y-3"
                      >
                        <div
                          onClick={() => toggleMenuSelection(mod.path, allChildPaths)}
                          className="flex items-center justify-between font-bold text-slate-900 dark:text-white cursor-pointer select-none"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="text-primary-500">
                              {isModChecked || checkedChildCount === allChildPaths.length ? (
                                <CheckSquare size={16} className="text-primary-600" />
                              ) : isModIndeterminate ? (
                                <div className="w-4 h-4 bg-primary-500 text-white rounded flex items-center justify-center text-[10px] font-bold">
                                  -
                                </div>
                              ) : (
                                <Square size={16} className="text-slate-300 dark:text-zinc-600" />
                              )}
                            </div>
                            <span className="text-sm">{mod.name}</span>
                            <span className="font-mono text-slate-400 text-[11px] font-normal">
                              ({mod.path})
                            </span>
                          </div>
                          {hasSubs && (
                            <span className="text-[11px] text-slate-400 font-normal">
                              已选 {checkedChildCount} / {allChildPaths.length} 个子菜单
                            </span>
                          )}
                        </div>

                        {/* Sub menus */}
                        {hasSubs && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-2 border-t border-slate-200/60 dark:border-zinc-700/50">
                            {mod.children!.map((sub) => {
                              const isSubChecked = selectedMenuPaths.has(sub.path);

                              return (
                                <div
                                  key={sub.path}
                                  onClick={() => toggleMenuSelection(sub.path)}
                                  className={`flex items-center gap-2 p-2.5 rounded-xl cursor-pointer transition-colors ${
                                    isSubChecked
                                      ? 'bg-blue-50/80 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200'
                                      : 'hover:bg-white dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300'
                                  }`}
                                >
                                  {isSubChecked ? (
                                    <CheckSquare size={14} className="text-primary-600 shrink-0" />
                                  ) : (
                                    <Square size={14} className="text-slate-300 dark:text-zinc-600 shrink-0" />
                                  )}
                                  <span className="font-medium truncate">{sub.name}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 2: 功能按钮权限（排除查询与重置） */}
              {permActiveTab === 'buttons' && (
                <div className="space-y-4">
                  {PAGE_PERMISSION_CONFIGS.filter((p) => p.buttons.length > 0).map(
                    (page) => {
                      const allPageBtnKeys = page.buttons.map((b) => b.key);
                      const checkedBtnCount = allPageBtnKeys.filter((k) =>
                        selectedButtonKeys.has(k)
                      ).length;
                      const isAllChecked = checkedBtnCount === allPageBtnKeys.length;

                      const togglePageAllButtons = () => {
                        const next = new Set(selectedButtonKeys);
                        if (isAllChecked) {
                          allPageBtnKeys.forEach((k) => next.delete(k));
                        } else {
                          allPageBtnKeys.forEach((k) => next.add(k));
                        }
                        allPageBtnKeys.forEach((k) => {
                          if (isAllChecked) next.delete(k);
                          else next.add(k);
                        });
                        // Update
                        allPageBtnKeys.forEach((k) => {
                          if (isAllChecked) {
                            next.delete(k);
                          } else {
                            next.add(k);
                          }
                        });
                      };

                      return (
                        <div
                          key={page.path}
                          className="bg-slate-50 dark:bg-zinc-800/40 rounded-2xl p-4 border border-slate-200/70 dark:border-zinc-700/60 space-y-3"
                        >
                          <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 bg-primary-500/10 text-primary-600 rounded-lg text-[10px]">
                                {page.module}
                              </span>
                              <span className="text-sm">{page.name}</span>
                              <span className="font-mono text-slate-400 text-[11px] font-normal">
                                ({page.path})
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-400 font-normal">
                              已选 {checkedBtnCount} / {page.buttons.length} 项操作按钮
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2 border-t border-slate-200/60 dark:border-zinc-700/50">
                            {page.buttons.map((btn) => {
                              const isChecked = selectedButtonKeys.has(btn.key);

                              return (
                                <div
                                  key={btn.key}
                                  onClick={() => toggleButtonSelection(btn.key)}
                                  className={`flex items-center gap-2 p-2.5 rounded-xl cursor-pointer transition-colors ${
                                    isChecked
                                      ? 'bg-blue-50/80 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200'
                                      : 'hover:bg-white dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300'
                                  }`}
                                >
                                  {isChecked ? (
                                    <CheckSquare size={14} className="text-primary-600 shrink-0" />
                                  ) : (
                                    <Square size={14} className="text-slate-300 dark:text-zinc-600 shrink-0" />
                                  )}
                                  <span className="font-medium truncate">{btn.name}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              )}

              {/* TAB 3: 数据字段权限 */}
              {permActiveTab === 'fields' && (
                <div className="space-y-4">
                  {PAGE_PERMISSION_CONFIGS.filter((p) => p.fields.length > 0).map(
                    (page) => {
                      const pageFieldsSet = selectedFieldKeysMap[page.path] || new Set();
                      const checkedFieldCount = page.fields.filter((f) =>
                        pageFieldsSet.has(f.key)
                      ).length;

                      return (
                        <div
                          key={page.path}
                          className="bg-slate-50 dark:bg-zinc-800/40 rounded-2xl p-4 border border-slate-200/70 dark:border-zinc-700/60 space-y-3"
                        >
                          <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-600 rounded-lg text-[10px]">
                                {page.module}
                              </span>
                              <span className="text-sm">{page.name} 数据列表</span>
                              <span className="font-mono text-slate-400 text-[11px] font-normal">
                                ({page.path})
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-400 font-normal">
                              已选 {checkedFieldCount} / {page.fields.length} 个可见字段
                            </span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 pt-2 border-t border-slate-200/60 dark:border-zinc-700/50">
                            {page.fields.map((field) => {
                              const isChecked = pageFieldsSet.has(field.key);

                              return (
                                <div
                                  key={field.key}
                                  onClick={() => toggleFieldSelection(page.path, field.key)}
                                  className={`flex items-center gap-2 p-2 rounded-xl cursor-pointer transition-colors ${
                                    isChecked
                                      ? 'bg-emerald-50/80 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200'
                                      : 'hover:bg-white dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300'
                                  }`}
                                >
                                  {isChecked ? (
                                    <CheckSquare size={14} className="text-emerald-600 shrink-0" />
                                  ) : (
                                    <Square size={14} className="text-slate-300 dark:text-zinc-600 shrink-0" />
                                  )}
                                  <span className="font-medium truncate">{field.name}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }
                  )}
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

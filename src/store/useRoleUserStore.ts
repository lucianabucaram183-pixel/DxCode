import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  getAllSystemMenuPaths,
  getAllSystemButtonKeys,
  getAllSystemFieldsMap,
  PAGE_PERMISSION_CONFIGS,
} from '../constants/permissions';

export interface RoleItem {
  id: string;                      // 角色ID
  name: string;                    // 角色名称
  remark?: string;                 // 备注
  userCount?: number;              // 关联用户数
  createdAt: string;               // 创建时间 (YYYY-MM-DD HH:mm:ss)
  updatedAt: string;               // 操作时间 (YYYY-MM-DD HH:mm:ss)
  operator: string;                // 操作人
  permissions: {
    menus: string[];               // 选中的菜单路径数组
    buttons: string[];             // 选中的功能按钮 key 数组
    fields: Record<string, string[]>; // 页面字段映射，key 为路由 path，value 为字段 key 数组
    maskedFields?: Record<string, string[]>; // 页面脱敏字段映射，key 为路由 path，value 为脱敏字段 key 数组
  };
}

export interface UserItem {
  id: string;                      // 用户ID
  account: string;                 // 登录账号
  name: string;                    // 员工姓名
  phone: string;                   // 手机号
  roles: string[];                 // 绑定的角色名称数组 (多选)
  status: '启用' | '禁用';          // 状态
  password?: string;               // 密码 (默认为 123456)
  createdAt: string;               // 创建时间
  updatedAt: string;               // 操作时间
  operator: string;                // 操作人
}

interface RoleUserState {
  roles: RoleItem[];
  users: UserItem[];

  // ─── 角色管理方法 ───
  addRole: (name: string, remark?: string, operator?: string) => { success: boolean; message: string };
  updateRole: (id: string, data: { name?: string; remark?: string; operator?: string }) => { success: boolean; message: string };
  deleteRole: (id: string) => { success: boolean; message: string };
  updateRolePermissions: (id: string, permissions: RoleItem['permissions'], operator?: string) => void;
  bindUsersToRole: (roleName: string, userIds: string[], operator?: string) => void;

  // ─── 用户管理方法 ───
  addUser: (user: { account: string; name: string; phone: string; roles: string[]; password?: string; operator?: string }) => { success: boolean; message: string };
  batchAddUsers: (users: Array<{ account: string; name: string; phone: string; roles: string[] }>, operator?: string) => { success: boolean; count: number; message: string };
  updateUser: (id: string, data: Partial<UserItem>, operator?: string) => { success: boolean; message: string };
  toggleUserStatus: (id: string, operator?: string) => void;
  deleteUser: (id: string) => { success: boolean; message: string };

  // ─── 权限查询与合并 ───
  getUserEffectivePermissions: (accountOrId: string) => {
    isSuperAdmin: boolean;
    menus: Set<string>;
    buttons: Set<string>;
    fields: Record<string, Set<string>>;
    maskedFields: Record<string, Set<string>>;
  };
}

// 格式化当前时间为 YYYY-MM-DD HH:mm:ss
const formatNow = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

// 默认全量权限（供超级管理员使用）
const getAllPermissionsPayload = () => ({
  menus: getAllSystemMenuPaths(),
  buttons: getAllSystemButtonKeys(),
  fields: getAllSystemFieldsMap(),
  maskedFields: {},
});

// 财务专员默认权限
const getFinancePermissionsPayload = () => {
  const menus = [
    '/',
    '/finance',
    '/finance/refund-service',
    '/finance/refund-app',
    '/finance/product-invoice',
    '/data-analysis/aggregate-reward',
    '/finance/aggregate-withdraw-audit',
    '/data-analysis',
    '/order',
    '/data-analysis/network-entry',
    '/data-analysis/deposit-cashback',
    '/merchant',
    '/merchant/list',
    '/merchant/operation-log',
  ];
  const buttons = [
    'btn:finance:service-refund:approve',
    'btn:finance:service-refund:reject',
    'btn:finance:service-refund:download',
    'btn:finance:service-refund:detail',
    'btn:finance:app-refund:approve',
    'btn:finance:app-refund:reject',
    'btn:finance:app-refund:download',
    'btn:finance:app-refund:detail',
    'btn:finance:invoice:issue',
    'btn:finance:invoice:download',
    'btn:finance:invoice:export',
    'btn:finance:reward:grant',
    'btn:finance:reward:export',
    'btn:finance:withdraw:approve',
    'btn:finance:withdraw:reject',
    'btn:finance:withdraw:export',
    'btn:finance:withdraw:detail',
    'btn:order:export',
    'btn:order:detail',
    'btn:merchant:operation-log:view-detail',
  ];
  const fields = getAllSystemFieldsMap();
  const maskedFields: Record<string, string[]> = {};
  return { menus, buttons, fields, maskedFields };
};

// 运营专员默认权限
const getOpsPermissionsPayload = () => {
  const menus = [
    '/',
    '/merchant',
    '/merchant/list',
    '/app-device',
    '/app-device/list',
    '/app-device/software-market',
    '/app-device/rewards',
    '/app-device/records',
    '/inventory',
    '/inventory/software',
    '/inventory/hardware',
    '/inventory/devices',
    '/inventory/inbound-audit',
  ];
  const buttons = [
    'btn:merchant:import',
    'btn:merchant:export',
    'btn:merchant:detail',
    'btn:app-device:commodity:add',
    'btn:app-device:commodity:edit',
    'btn:app-device:commodity:toggle-status',
    'btn:app-device:order:detail',
    'btn:app-device:order:export',
    'btn:inv-soft:transfer',
    'btn:inv-soft:export',
    'btn:inv-hard:transfer',
    'btn:inv-hard:export',
    'btn:inv-dev:transfer',
    'btn:inv-dev:export',
    'btn:inbound:audit:approve',
    'btn:inbound:audit:reject',
    'btn:inbound:audit:detail',
    'btn:inbound:audit:export',
  ];
  const fields = getAllSystemFieldsMap();
  const maskedFields: Record<string, string[]> = {};
  return { menus, buttons, fields, maskedFields };
};

const getGroupPermissionsPayload = (): RoleItem['permissions'] => {
  const menus = [
    '/',
    '/team',
    '/team/member-log',
    '/team/transfer-audit',
    '/bank-activity/merchants',
    '/bank-activity/policies',
    '/bank-activity/tags',
    '/bank-activity/subsidies',
    '/bank-activity/quota-changes',
    '/merchant',
    '/merchant/initial-review',
    '/merchant/review-records',
    '/merchant/info-change-review',
    '/merchant/list',
    '/merchant/clear-records',
    '/order',
    '/data-analysis',
    '/data-analysis/network-entry',
    '/data-analysis/locked-customer',
    '/data-analysis/device-activation',
    '/data-analysis/device-achievement',
    '/data-analysis/deposit-cashback',
    '/ops/deposit',
    '/ops/deposit/mode',
    '/ops/deposit/channel',
    '/ops/deposit/merchant',
    '/ops/deposit/unified',
    '/ops/deposit/order',
    '/ops/product-archive',
    '/ops/product-audit',
    '/app-device',
    '/app-device/list',
    '/app-device/software-market',
    '/app-device/rewards',
    '/app-device/records',
    '/inventory',
    '/inventory/software',
    '/inventory/hardware',
    '/inventory/devices',
    '/inventory/device-transfer-records',
    '/inventory/software-transfer-records',
    '/inventory/hardware-transfer-records',
    '/inventory/device-bind-records',
    '/inventory/hardware-bind-records',
    '/inventory/device-deposit-records',
    '/inventory/inbound-audit',
    '/value-added',
    '/value-added/products',
    '/value-added/applications',
    '/value-added/agent-applications',
    '/value-added/amap-store',
    '/value-added/taobao-flowcoin',
    '/finance',
    '/finance/refund-service',
    '/finance/refund-app',
    '/finance/product-invoice',
    '/data-analysis/aggregate-reward',
    '/finance/aggregate-withdraw-audit',
    '/risk',
    '/risk/fence',
    '/risk/interception',
    '/risk/anomaly',
    '/risk/device',
  ];
  const buttons = getAllSystemButtonKeys().filter((k) => !k.startsWith('btn:system:'));
  const fields = getAllSystemFieldsMap();
  const maskedFields: Record<string, string[]> = {};
  return { menus, buttons, fields, maskedFields };
};

const getOpCenterPermissionsPayload = (): RoleItem['permissions'] => {
  const menus = [
    '/',
    '/team',
    '/team/member-log',
    '/team/transfer-audit',
    '/bank-activity/merchants',
    '/bank-activity/policies',
    '/bank-activity/tags',
    '/bank-activity/subsidies',
    '/bank-activity/quota-changes',
    '/merchant',
    '/merchant/initial-review',
    '/merchant/review-records',
    '/merchant/list',
    '/merchant/clear-records',
    '/order',
    '/data-analysis',
    '/data-analysis/network-entry',
    '/data-analysis/locked-customer',
    '/data-analysis/device-activation',
    '/data-analysis/device-achievement',
    '/data-analysis/deposit-cashback',
    '/app-device',
    '/app-device/list',
    '/app-device/software-market',
    '/app-device/rewards',
    '/app-device/records',
    '/inventory',
    '/inventory/software',
    '/inventory/hardware',
    '/inventory/devices',
    '/inventory/device-transfer-records',
    '/inventory/software-transfer-records',
    '/inventory/hardware-transfer-records',
    '/inventory/device-bind-records',
    '/inventory/hardware-bind-records',
    '/inventory/device-deposit-records',
    '/value-added',
    '/value-added/applications',
    '/value-added/agent-applications',
    '/value-added/amap-store',
    '/value-added/taobao-flowcoin',
    '/finance',
    '/data-analysis/aggregate-reward',
    '/finance/aggregate-withdraw-audit',
  ];
  const buttons = [
    'btn:team:add',
    'btn:team:edit',
    'btn:team:member-adjust',
    'btn:team:export',
    'btn:bank-act:merchant:detail',
    'btn:bank-act:merchant:export',
    'btn:bank-act:policy:detail',
    'btn:bank-act:policy:export',
    'btn:bank-act:tag:export',
    'btn:bank-act:subsidy:history',
    'btn:bank-act:subsidy:export',
    'btn:bank-act:quota:export',
    'btn:audit:initial:approve',
    'btn:audit:initial:reject',
    'btn:audit:initial:detail',
    'btn:audit:record:export',
    'btn:audit:record:detail',
    'btn:merchant:import',
    'btn:merchant:export',
    'btn:merchant:detail',
    'btn:merchant:change',
    'btn:merchant:bind-terminal',
    'btn:merchant:sync-terminal-status',
    'btn:order:export',
    'btn:order:detail',
    'btn:analysis:entry:export',
    'btn:analysis:locked:export',
    'btn:analysis:dev-act:export',
    'btn:analysis:dev-achieve:export',
    'btn:analysis:cashback:export',
    'btn:app-device:order:detail',
    'btn:app-device:order:export',
    'btn:app-device:reward:export',
    'btn:inv-soft:transfer',
    'btn:inv-soft:export',
    'btn:inv-hard:transfer',
    'btn:inv-hard:export',
    'btn:inv-dev:transfer',
    'btn:inv-dev:export',
    'btn:inv-rec:dev:export',
    'btn:inv-rec:soft:export',
    'btn:inv-rec:hard:export',
    'btn:inv-bind:dev:export',
    'btn:inv-bind:hard:export',
    'btn:va:app:export',
    'btn:va:app:detail',
    'btn:va:amap:export',
    'btn:va:amap:detail',
    'btn:va:tb:export',
    'btn:va:tb:detail',
    'btn:finance:withdraw:approve',
    'btn:finance:withdraw:export',
    'btn:finance:withdraw:detail',
    'btn:finance:reward:grant',
    'btn:finance:reward:export',
  ];
  const fields = getAllSystemFieldsMap();
  const maskedFields: Record<string, string[]> = {
    '/bank-activity/merchants': ['settlementPersonCardNo', 'settlementAccount'],
  };
  return { menus, buttons, fields, maskedFields };
};

const getBranchPermissionsPayload = (): RoleItem['permissions'] => {
  const menus = [
    '/',
    '/team',
    '/bank-activity/merchants',
    '/bank-activity/policies',
    '/bank-activity/subsidies',
    '/bank-activity/quota-changes',
    '/merchant',
    '/merchant/initial-review',
    '/merchant/list',
    '/merchant/clear-records',
    '/order',
    '/data-analysis',
    '/data-analysis/network-entry',
    '/data-analysis/locked-customer',
    '/data-analysis/device-activation',
    '/data-analysis/device-achievement',
    '/data-analysis/deposit-cashback',
    '/app-device',
    '/app-device/list',
    '/app-device/rewards',
    '/app-device/records',
    '/inventory',
    '/inventory/software',
    '/inventory/hardware',
    '/inventory/devices',
    '/inventory/device-transfer-records',
    '/inventory/device-bind-records',
    '/value-added',
    '/value-added/applications',
    '/value-added/amap-store',
    '/value-added/taobao-flowcoin',
  ];
  const buttons = [
    'btn:team:edit',
    'btn:team:export',
    'btn:bank-act:merchant:detail',
    'btn:bank-act:merchant:export',
    'btn:bank-act:policy:detail',
    'btn:bank-act:policy:export',
    'btn:bank-act:subsidy:history',
    'btn:bank-act:subsidy:export',
    'btn:bank-act:quota:export',
    'btn:audit:initial:approve',
    'btn:audit:initial:detail',
    'btn:merchant:export',
    'btn:merchant:detail',
    'btn:merchant:change',
    'btn:order:export',
    'btn:order:detail',
    'btn:analysis:entry:export',
    'btn:analysis:locked:export',
    'btn:analysis:dev-act:export',
    'btn:analysis:dev-achieve:export',
    'btn:analysis:cashback:export',
    'btn:app-device:order:detail',
    'btn:app-device:order:export',
    'btn:app-device:reward:export',
    'btn:inv-soft:transfer',
    'btn:inv-soft:export',
    'btn:inv-hard:transfer',
    'btn:inv-hard:export',
    'btn:inv-dev:transfer',
    'btn:inv-dev:export',
    'btn:inv-rec:dev:export',
    'btn:inv-bind:dev:export',
    'btn:va:app:export',
    'btn:va:app:detail',
    'btn:va:amap:export',
    'btn:va:amap:detail',
    'btn:va:tb:export',
    'btn:va:tb:detail',
  ];
  const fields = getAllSystemFieldsMap();
  const maskedFields: Record<string, string[]> = {
    '/bank-activity/merchants': ['settlementPersonCardNo', 'settlementAccount'],
  };
  return { menus, buttons, fields, maskedFields };
};

// 初始默认角色
const INITIAL_ROLES: RoleItem[] = [
  {
    id: 'ROLE_001',
    name: '超级管理员',
    remark: '拥有系统全部功能模块、所有操作按钮以及全部数据字段的最高管理权限',
    userCount: 2,
    createdAt: '2026-01-01 00:00:00',
    updatedAt: '2026-08-19 12:00:00',
    operator: '系统初始化',
    permissions: getAllPermissionsPayload(),
  },
  {
    id: 'ROLE_006',
    name: '集团',
    remark: '拥有集团级全局经营监控、组织架构调配、多维数据分析、商户与库存统筹权限',
    userCount: 1,
    createdAt: '2026-01-10 09:00:00',
    updatedAt: '2026-08-20 12:00:00',
    operator: '系统初始化',
    permissions: getGroupPermissionsPayload(),
  },
  {
    id: 'ROLE_007',
    name: '运营中心',
    remark: '负责大区运营中心业务统筹、团队协作、商户拓展、数据分析及库存设备划拨',
    userCount: 1,
    createdAt: '2026-01-15 10:00:00',
    updatedAt: '2026-08-20 12:00:00',
    operator: '系统初始化',
    permissions: getOpCenterPermissionsPayload(),
  },
  {
    id: 'ROLE_008',
    name: '分公司',
    remark: '负责属地分公司商户拓展审核、团队成员管理、设备流转及业务数据统计',
    userCount: 1,
    createdAt: '2026-01-20 11:00:00',
    updatedAt: '2026-08-20 12:00:00',
    operator: '系统初始化',
    permissions: getBranchPermissionsPayload(),
  },
  {
    id: 'ROLE_002',
    name: '财务主管',
    remark: '负责押金退款审核、智慧经营退款、发票管理、提现审批与奖励发放',
    userCount: 1,
    createdAt: '2026-02-10 10:30:00',
    updatedAt: '2026-08-18 15:20:00',
    operator: 'admin',
    permissions: getFinancePermissionsPayload(),
  },
  {
    id: 'ROLE_003',
    name: '运营专员',
    remark: '负责商户管理、智慧经营商品维护、库存划拨及入库审核协同',
    userCount: 2,
    createdAt: '2026-03-15 09:15:00',
    updatedAt: '2026-08-17 11:45:00',
    operator: 'admin',
    permissions: getOpsPermissionsPayload(),
  },
  {
    id: 'ROLE_004',
    name: '风控合规专员',
    remark: '负责电子围栏、交易拦截记录审核与商户入网合规审核',
    userCount: 1,
    createdAt: '2026-04-01 14:00:00',
    updatedAt: '2026-08-16 16:30:00',
    operator: 'admin',
    permissions: {
      menus: ['/', '/audit', '/merchant', '/merchant/list', '/merchant/operation-log', '/merchant/initial-review', '/merchant/review-records', '/risk', '/risk/fence', '/risk/interception', '/risk/anomaly', '/risk/device'],
      buttons: ['btn:audit:initial:approve', 'btn:audit:initial:reject', 'btn:audit:initial:detail', 'btn:risk:intercept:release', 'btn:risk:fence:add', 'btn:merchant:operation-log:view-detail'],
      fields: getAllSystemFieldsMap(),
    },
  },
  {
    id: 'ROLE_005',
    name: '渠道业务员',
    remark: '仅可查看归属团队的商户、交易明细与设备激活达标数据',
    userCount: 0,
    createdAt: '2026-05-20 11:00:00',
    updatedAt: '2026-08-15 09:00:00',
    operator: 'admin',
    permissions: {
      menus: ['/', '/merchant', '/merchant/list', '/data-analysis', '/order', '/data-analysis/network-entry', '/data-analysis/device-activation'],
      buttons: ['btn:merchant:detail', 'btn:order:detail'],
      fields: getAllSystemFieldsMap(),
    },
  },
];

// 初始默认用户
const INITIAL_USERS: UserItem[] = [
  {
    id: 'USR_001',
    account: 'admin',
    name: '陈志远',
    phone: '18888888888',
    roles: ['超级管理员'],
    status: '启用',
    password: 'admin123',
    createdAt: '2026-01-01 00:00:00',
    updatedAt: '2026-08-19 12:00:00',
    operator: '系统初始化',
  },
  {
    id: 'USR_002',
    account: 'cbb',
    name: '陈彬彬',
    phone: '13900001111',
    roles: ['超级管理员'],
    status: '启用',
    password: '123456',
    createdAt: '2026-02-01 10:00:00',
    updatedAt: '2026-08-19 14:30:00',
    operator: 'admin',
  },
  {
    id: 'USR_006',
    account: 'group_admin',
    name: '刘建军',
    phone: '13800000001',
    roles: ['集团'],
    status: '启用',
    password: '123456',
    createdAt: '2026-01-10 09:00:00',
    updatedAt: '2026-08-20 12:00:00',
    operator: '系统初始化',
  },
  {
    id: 'USR_007',
    account: 'op_center_admin',
    name: '王丽华',
    phone: '13800000002',
    roles: ['运营中心'],
    status: '启用',
    password: '123456',
    createdAt: '2026-01-15 10:00:00',
    updatedAt: '2026-08-20 12:00:00',
    operator: '系统初始化',
  },
  {
    id: 'USR_008',
    account: 'branch_admin',
    name: '张伟民',
    phone: '13800000003',
    roles: ['分公司'],
    status: '启用',
    password: '123456',
    createdAt: '2026-01-20 11:00:00',
    updatedAt: '2026-08-20 12:00:00',
    operator: '系统初始化',
  },
  {
    id: 'USR_003',
    account: 'finance_mgr',
    name: '张财务',
    phone: '13800138001',
    roles: ['财务主管'],
    status: '启用',
    password: '123456',
    createdAt: '2026-03-01 11:00:00',
    updatedAt: '2026-08-18 15:20:00',
    operator: 'admin',
  },
  {
    id: 'USR_004',
    account: 'ops_user',
    name: '王运营',
    phone: '13800138002',
    roles: ['运营专员'],
    status: '启用',
    password: '123456',
    createdAt: '2026-03-10 14:30:00',
    updatedAt: '2026-08-17 11:45:00',
    operator: 'admin',
  },
  {
    id: 'USR_005',
    account: 'risk_user',
    name: '李风控',
    phone: '13800138003',
    roles: ['风控合规专员'],
    status: '启用',
    password: '123456',
    createdAt: '2026-04-05 09:40:00',
    updatedAt: '2026-08-16 16:30:00',
    operator: 'admin',
  },
  {
    id: 'USR_009',
    account: 'test_disabled',
    name: '赵离职',
    phone: '13800138004',
    roles: ['运营专员'],
    status: '禁用',
    password: '123456',
    createdAt: '2026-05-12 16:20:00',
    updatedAt: '2026-08-10 10:00:00',
    operator: 'admin',
  },
];

export const useRoleUserStore = create<RoleUserState>()(
  persist(
    (set, get) => ({
      roles: INITIAL_ROLES,
      users: INITIAL_USERS,

      // ─── 角色管理方法 ───

      addRole: (name, remark = '', operator) => {
        const trimmedName = name.trim();
        if (!trimmedName) {
          return { success: false, message: '角色名称不能为空！' };
        }
        const state = get();
        if (state.roles.some((r) => r.name.toLowerCase() === trimmedName.toLowerCase())) {
          return { success: false, message: '已存在同名角色，请更换角色名称！' };
        }

        const newRole: RoleItem = {
          id: `ROLE_${Date.now().toString().slice(-6)}`,
          name: trimmedName,
          remark: remark.trim(),
          userCount: 0,
          createdAt: formatNow(),
          updatedAt: formatNow(),
          operator: operator || localStorage.getItem('user_name') || '当前用户',
          permissions: {
            menus: ['/'],
            buttons: [],
            fields: {},
          },
        };

        set({ roles: [newRole, ...state.roles] });
        return { success: true, message: `角色【${trimmedName}】创建成功！` };
      },

      updateRole: (id, data) => {
        const state = get();
        const role = state.roles.find((r) => r.id === id);
        if (!role) return { success: false, message: '未找到指定角色！' };

        if (data.name && data.name.trim() !== role.name) {
          const newName = data.name.trim();
          if (state.roles.some((r) => r.id !== id && r.name.toLowerCase() === newName.toLowerCase())) {
            return { success: false, message: '角色名称已存在，请更换！' };
          }
          // 同步更新已绑定该角色名称的用户关联
          const oldName = role.name;
          const updatedUsers = state.users.map((u) => {
            if (u.roles.includes(oldName)) {
              return {
                ...u,
                roles: u.roles.map((rn) => (rn === oldName ? newName : rn)),
                updatedAt: formatNow(),
              };
            }
            return u;
          });

          set({
            users: updatedUsers,
            roles: state.roles.map((r) =>
              r.id === id
                ? {
                    ...r,
                    name: newName,
                    remark: data.remark !== undefined ? data.remark : r.remark,
                    updatedAt: formatNow(),
                    operator: data.operator || localStorage.getItem('user_name') || r.operator,
                  }
                : r
            ),
          });
          return { success: true, message: '角色修改成功！' };
        }

        set({
          roles: state.roles.map((r) =>
            r.id === id
              ? {
                  ...r,
                  remark: data.remark !== undefined ? data.remark : r.remark,
                  updatedAt: formatNow(),
                  operator: data.operator || localStorage.getItem('user_name') || r.operator,
                }
              : r
          ),
        });
        return { success: true, message: '角色修改成功！' };
      },

      deleteRole: (id) => {
        const state = get();
        const role = state.roles.find((r) => r.id === id);
        if (!role) return { success: false, message: '角色不存在！' };
        if (role.name === '超级管理员') {
          return { success: false, message: '系统内置【超级管理员】角色受保护，不可删除！' };
        }

        // 清理用户的关联角色
        const updatedUsers = state.users.map((u) => ({
          ...u,
          roles: u.roles.filter((rn) => rn !== role.name),
        }));

        set({
          roles: state.roles.filter((r) => r.id !== id),
          users: updatedUsers,
        });
        return { success: true, message: `角色【${role.name}】已删除！` };
      },

      updateRolePermissions: (id, permissions, operator) => {
        const state = get();
        set({
          roles: state.roles.map((r) =>
            r.id === id
              ? {
                  ...r,
                  permissions,
                  updatedAt: formatNow(),
                  operator: operator || localStorage.getItem('user_name') || r.operator,
                }
              : r
          ),
        });
      },

      bindUsersToRole: (roleName, userIds, operator) => {
        const state = get();
        const updatedUsers = state.users.map((u) => {
          const shouldHave = userIds.includes(u.id);
          const hasRole = u.roles.includes(roleName);
          if (shouldHave && !hasRole) {
            return { ...u, roles: [...u.roles, roleName], updatedAt: formatNow(), operator: operator || u.operator };
          }
          if (!shouldHave && hasRole) {
            return { ...u, roles: u.roles.filter((r) => r !== roleName), updatedAt: formatNow(), operator: operator || u.operator };
          }
          return u;
        });

        // 重新计算各角色关联用户数
        const updatedRoles = state.roles.map((r) => ({
          ...r,
          userCount: updatedUsers.filter((u) => u.roles.includes(r.name)).length,
        }));

        set({ users: updatedUsers, roles: updatedRoles });
      },

      // ─── 用户管理方法 ───

      addUser: (userData) => {
        const account = userData.account.trim();
        const name = userData.name.trim();
        const phone = userData.phone.trim();

        if (!account || !name || !phone) {
          return { success: false, message: '请完整填写账号、姓名和手机号！' };
        }
        if (!userData.roles || userData.roles.length === 0) {
          return { success: false, message: '请至少选择一个绑定角色！' };
        }

        const state = get();
        if (state.users.some((u) => u.account.toLowerCase() === account.toLowerCase())) {
          return { success: false, message: `登录账号【${account}】已存在，请更换！` };
        }

        const newUser: UserItem = {
          id: `USR_${Date.now().toString().slice(-6)}`,
          account,
          name,
          phone,
          roles: userData.roles,
          status: '启用',
          password: userData.password || '123456',
          createdAt: formatNow(),
          updatedAt: formatNow(),
          operator: userData.operator || localStorage.getItem('user_name') || '系统操作员',
        };

        const updatedUsers = [newUser, ...state.users];
        const updatedRoles = state.roles.map((r) => ({
          ...r,
          userCount: updatedUsers.filter((u) => u.roles.includes(r.name)).length,
        }));

        set({ users: updatedUsers, roles: updatedRoles });
        return { success: true, message: `员工【${name} (${account})】新增成功，默认密码为 123456` };
      },

      batchAddUsers: (importList, operator) => {
        if (!importList || importList.length === 0) {
          return { success: false, count: 0, message: '待导入列表为空！' };
        }

        const state = get();
        const existingAccounts = new Set(state.users.map((u) => u.account.toLowerCase()));
        const newUsers: UserItem[] = [];
        let skipped = 0;

        importList.forEach((item, idx) => {
          const account = item.account?.toString().trim();
          const name = item.name?.toString().trim();
          const phone = item.phone?.toString().trim();
          const roles = Array.isArray(item.roles) && item.roles.length > 0 ? item.roles : ['渠道业务员'];

          if (account && name && !existingAccounts.has(account.toLowerCase())) {
            existingAccounts.add(account.toLowerCase());
            newUsers.push({
              id: `USR_${Date.now()}_${idx}`,
              account,
              name,
              phone: phone || '—',
              roles,
              status: '启用',
              password: '123456',
              createdAt: formatNow(),
              updatedAt: formatNow(),
              operator: operator || localStorage.getItem('user_name') || '批量导入',
            });
          } else {
            skipped++;
          }
        });

        if (newUsers.length === 0) {
          return { success: false, count: 0, message: `全部 ${skipped} 条记录因账号已存在或格式不完整被跳过！` };
        }

        const allUsers = [...newUsers, ...state.users];
        const updatedRoles = state.roles.map((r) => ({
          ...r,
          userCount: allUsers.filter((u) => u.roles.includes(r.name)).length,
        }));

        set({ users: allUsers, roles: updatedRoles });
        return {
          success: true,
          count: newUsers.length,
          message: `成功批量导入 ${newUsers.length} 位员工（默认密码 123456）${skipped > 0 ? `，跳过 ${skipped} 条重复账号` : ''}！`,
        };
      },

      updateUser: (id, data, operator) => {
        const state = get();
        const user = state.users.find((u) => u.id === id);
        if (!user) return { success: false, message: '用户不存在！' };

        const updatedUsers = state.users.map((u) =>
          u.id === id
            ? {
                ...u,
                ...data,
                updatedAt: formatNow(),
                operator: operator || localStorage.getItem('user_name') || u.operator,
              }
            : u
        );

        const updatedRoles = state.roles.map((r) => ({
          ...r,
          userCount: updatedUsers.filter((u) => u.roles.includes(r.name)).length,
        }));

        set({ users: updatedUsers, roles: updatedRoles });
        return { success: true, message: '员工信息更新成功！' };
      },

      toggleUserStatus: (id, operator) => {
        const state = get();
        set({
          users: state.users.map((u) =>
            u.id === id
              ? {
                  ...u,
                  status: u.status === '启用' ? '禁用' : '启用',
                  updatedAt: formatNow(),
                  operator: operator || localStorage.getItem('user_name') || u.operator,
                }
              : u
          ),
        });
      },

      deleteUser: (id) => {
        const state = get();
        const user = state.users.find((u) => u.id === id);
        if (!user) return { success: false, message: '用户不存在！' };
        if (user.account === 'admin') {
          return { success: false, message: '超级管理员内置账号 admin 受保护，不可删除！' };
        }

        const remainingUsers = state.users.filter((u) => u.id !== id);
        const updatedRoles = state.roles.map((r) => ({
          ...r,
          userCount: remainingUsers.filter((u) => u.roles.includes(r.name)).length,
        }));

        set({ users: remainingUsers, roles: updatedRoles });
        return { success: true, message: `用户【${user.name}】已成功删除！` };
      },

      // ─── 权限查询与合并（多角色取并集） ───

      getUserEffectivePermissions: (accountOrId) => {
        const state = get();
        const user = state.users.find(
          (u) => u.id === accountOrId || u.account.toLowerCase() === accountOrId.toLowerCase()
        );

        // 超级管理员账号或未命中时降级
        const isSuper = user?.account === 'admin' || user?.roles.includes('超级管理员');

        if (isSuper) {
          const allMenus = new Set(getAllSystemMenuPaths());
          const allButtons = new Set(getAllSystemButtonKeys());
          const allFieldsMap = getAllSystemFieldsMap();
          const allFields: Record<string, Set<string>> = {};
          Object.keys(allFieldsMap).forEach((p) => {
            allFields[p] = new Set(allFieldsMap[p]);
          });
          return {
            isSuperAdmin: true,
            menus: allMenus,
            buttons: allButtons,
            fields: allFields,
            maskedFields: {},
          };
        }

        if (!user || user.roles.length === 0) {
          return {
            isSuperAdmin: false,
            menus: new Set(['/']),
            buttons: new Set(),
            fields: {},
            maskedFields: {},
          };
        }

        // 收集该用户所有绑定角色的权限并集
        const userRoleItems = state.roles.filter((r) => user.roles.includes(r.name));
        const effectiveMenus = new Set<string>(['/']);
        const effectiveButtons = new Set<string>();
        const effectiveFields: Record<string, Set<string>> = {};
        const effectiveMaskedFields: Record<string, Set<string>> = {};

        userRoleItems.forEach((r) => {
          r.permissions.menus.forEach((m) => effectiveMenus.add(m));
          r.permissions.buttons.forEach((b) => effectiveButtons.add(b));
          Object.keys(r.permissions.fields || {}).forEach((p) => {
            if (!effectiveFields[p]) {
              effectiveFields[p] = new Set();
            }
            r.permissions.fields[p].forEach((f) => effectiveFields[p].add(f));
          });
          Object.keys(r.permissions.maskedFields || {}).forEach((p) => {
            if (!effectiveMaskedFields[p]) {
              effectiveMaskedFields[p] = new Set();
            }
            (r.permissions.maskedFields?.[p] || []).forEach((f) => effectiveMaskedFields[p].add(f));
          });
        });

        return {
          isSuperAdmin: false,
          menus: effectiveMenus,
          buttons: effectiveButtons,
          fields: effectiveFields,
          maskedFields: effectiveMaskedFields,
        };
      },
    }),
    {
      name: 'dxcl_role_user_storage_v4',
      merge: (persistedState: any, currentState: any) => {
        if (!persistedState) return currentState;

        const roles: RoleItem[] = [...(persistedState.roles || [])];
        // 自动增量补充尚未存在的内置角色（如集团、运营中心、分公司等）
        INITIAL_ROLES.forEach((initRole) => {
          if (!roles.some((r) => r.id === initRole.id || r.name === initRole.name)) {
            roles.push(initRole);
          }
        });
        // 内置角色的菜单权限增量补齐：新增的系统菜单（如转移审核）对存量角色同样生效，
        // 避免已登录过的用户刷新后仍看不到新菜单（仅做并集，不移除用户已勾选的权限）
        const builtinMenuDeltas: Record<string, string[]> = {
          集团: ['/team/transfer-audit'],
          运营中心: ['/team/transfer-audit'],
        };
        roles.forEach((role) => {
          const delta = builtinMenuDeltas[role.name];
          if (!delta || !role.permissions) return;
          const menus = role.permissions.menus || [];
          const merged = Array.from(new Set([...menus, ...delta]));
          if (merged.length !== menus.length) {
            role.permissions = { ...role.permissions, menus: merged };
          }
        });

        const users: UserItem[] = [...(persistedState.users || [])];
        // 自动增量补充尚未存在的内置用户账号，并同步内置账号的展示姓名（保证操作人显示真实人名）
        INITIAL_USERS.forEach((initUser) => {
          const existed = users.find(
            (u) => u.id === initUser.id || u.account.toLowerCase() === initUser.account.toLowerCase(),
          );
          if (!existed) {
            users.push(initUser);
          } else if (existed.name !== initUser.name) {
            users[users.indexOf(existed)] = { ...existed, name: initUser.name };
          }
        });

        return {
          ...currentState,
          ...persistedState,
          roles,
          users,
        };
      },
    }
  )
);

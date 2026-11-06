/**
 * 演示账号清单（登录页快捷登录、顶栏「切换账号」共用同一份口径）
 * 说明：orgId / orgName / orgLevel 决定该账号的数据可见范围：
 *      - 无 orgId（超级管理员）：可见全部数据；
 *      - orgLevel === '集团'：可见全部数据；
 *      - 其余账号：仅可见「审核上级为本人机构」的转移申请等数据。
 */
export interface DemoAccount {
  account: string;
  /** 角色名（与角色配置中的角色名一致） */
  role: string;
  orgId?: string;
  orgName?: string;
  orgLevel?: '集团' | '运营中心' | '分公司' | '团队';
  /** 面板中的职责说明 */
  desc: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    account: 'admin',
    role: '超级管理员',
    desc: '集团总部 · 全部数据可见',
  },
  {
    account: 'group_admin',
    role: '集团',
    orgId: 'ORG001',
    orgName: '多鑫集团',
    orgLevel: '集团',
    desc: '多鑫集团 · 集团级审批',
  },
  {
    account: 'op_center_admin',
    role: '运营中心',
    orgId: 'ORG002',
    orgName: '华东运营中心',
    orgLevel: '运营中心',
    desc: '华东运营中心 · 审核下级转移申请',
  },
  {
    account: 'branch_admin',
    role: '分公司',
    orgId: 'ORG004',
    orgName: '上海分公司',
    orgLevel: '分公司',
    desc: '上海分公司 · 发起转移申请',
  },
];

/** 账号 → 演示账号信息 */
export const DEMO_ACCOUNT_MAP: Record<string, DemoAccount> = DEMO_ACCOUNTS.reduce(
  (acc, item) => {
    acc[item.account.toLowerCase()] = item;
    return acc;
  },
  {} as Record<string, DemoAccount>
);

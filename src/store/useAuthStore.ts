import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  username: string;
  role: string;
  /** 当前用户所属组织（可选，用于组织树等场景按归属过滤） */
  orgId?: string;
  orgName?: string;
  orgLevel?: '集团' | '运营中心' | '分公司' | '团队';
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (user: User) => void;
  logout: () => void;
  /**
   * 切换账号（不刷新页面）：
   * 仅替换登录身份，内存中的业务数据（转移申请、审核记录等）保持不变，
   * 便于「分公司提交申请 → 切换到运营中心立即审核」的演示链路。
   */
  switchUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      login: (user) => {
        localStorage.setItem('user_name', user.username);
        set({ user, isAuthenticated: true });
      },
      logout: () => {
        localStorage.removeItem('user_name');
        set({ user: null, isAuthenticated: false });
      },
      switchUser: (user) => {
        localStorage.setItem('user_name', user.username);
        set({ user, isAuthenticated: true });
      },
    }),
    {
      name: 'dxcl_auth_storage_v1',
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    }
  )
);

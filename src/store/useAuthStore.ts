import { create } from 'zustand';

interface User {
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
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  login: (user) => set({ user, isAuthenticated: true }),
  logout: () => set({ user: null, isAuthenticated: false }),
}));

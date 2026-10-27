import { create } from 'zustand';

export interface TagView {
  path: string;
  name: string;
}

interface TagsState {
  visitedViews: TagView[];
  addVisitedView: (view: TagView) => void;
  delVisitedView: (path: string) => void;
  delOthersViews: (path: string) => void;
  delAllViews: () => void;
}

export const useTagsStore = create<TagsState>((set) => ({
  visitedViews: [],
  addVisitedView: (view) => set((state) => {
    const existing = state.visitedViews.find(v => v.path === view.path);
    if (existing) {
      // 路径已存在但名称变化（如菜单改名）时同步更新名称
      if (existing.name !== view.name) {
        return { visitedViews: state.visitedViews.map(v => (v.path === view.path ? { ...v, name: view.name } : v)) };
      }
      return state;
    }
    return { visitedViews: [...state.visitedViews, view] };
  }),
  delVisitedView: (path) => set((state) => ({
    visitedViews: state.visitedViews.filter(v => v.path !== path)
  })),
  delOthersViews: (path) => set((state) => ({
    visitedViews: state.visitedViews.filter(v => v.path === path || v.path === '/')
  })),
  delAllViews: () => set({ visitedViews: [] }),
}));

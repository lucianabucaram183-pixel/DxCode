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
    if (state.visitedViews.some(v => v.path === view.path)) return state;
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

import { create } from 'zustand';

interface LayoutState {
  isSidebarCollapsed: boolean;
  toggleSidebar: () => void;
  themeMode: 'light' | 'dark';
  primaryColor: 'blue' | 'emerald' | 'purple' | 'amber' | 'rose';
  toggleThemeMode: () => void;
  setPrimaryColor: (color: 'blue' | 'emerald' | 'purple' | 'amber' | 'rose') => void;
}

export const useLayoutStore = create<LayoutState>((set) => {
  const savedTheme = (localStorage.getItem('themeMode') as 'light' | 'dark') || 'light';
  const savedColor = (localStorage.getItem('primaryColor') as 'blue' | 'emerald' | 'purple' | 'amber' | 'rose') || 'blue';

  // Ensure initial bootstrap of document class on hydration
  if (typeof window !== 'undefined') {
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  return {
    isSidebarCollapsed: false,
    toggleSidebar: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
    themeMode: savedTheme,
    primaryColor: savedColor,
    toggleThemeMode: () => set((state) => {
      const nextMode = state.themeMode === 'light' ? 'dark' : 'light';
      localStorage.setItem('themeMode', nextMode);
      if (nextMode === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return { themeMode: nextMode };
    }),
    setPrimaryColor: (color) => {
      localStorage.setItem('primaryColor', color);
      set({ primaryColor: color });
    }
  };
});


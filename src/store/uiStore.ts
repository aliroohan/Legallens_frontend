import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

const LEGACY_THEME_KEY = 'legallens_theme';

function lockLightTheme() {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = 'light';
    document.documentElement.style.colorScheme = 'light';
  }
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(LEGACY_THEME_KEY);
  }
}

lockLightTheme();

interface UiState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
}

export const useUiStore = create<UiState>()(
  devtools(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
    }),
    { name: 'UiStore' }
  )
);

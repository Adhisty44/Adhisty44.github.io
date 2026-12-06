/**
 * Central reactive store — lightweight state machine for the scroll-driven
 * experience (WEB.md §5). No external dependency; simple pub/sub.
 */

export type Mode =
  | 'LOADING'
  | 'HERO_LOCKED'
  | 'INTRO_TRANSITION'
  | 'SCROLL_TOUR'
  | 'FREE_EXPLORE';

export type Scene =
  | 'hero'
  | 'character'
  | 'shelf'
  | 'experience'
  | 'certs'
  | 'laptop';

export type Theme = 'light' | 'dark';

export interface AppState {
  mode: Mode;
  activeScene: Scene;
  progress: number;
  theme: Theme;
}

type Listener = (next: AppState, prev: AppState) => void;

const INITIAL: AppState = {
  mode: 'LOADING',
  activeScene: 'hero',
  progress: 0,
  theme: 'light',
};

function createStore() {
  let current: AppState = { ...INITIAL };
  const listeners = new Set<Listener>();

  const get = (): AppState => current;

  const subscribe = (fn: Listener): (() => void) => {
    listeners.add(fn);
    fn(current, current);
    return () => {
      listeners.delete(fn);
    };
  };

  const set = (patch: Partial<AppState>): AppState => {
    const prev = current;
    let changed = false;
    (Object.keys(patch) as (keyof AppState)[]).forEach((key) => {
      if (patch[key] !== undefined && patch[key] !== prev[key]) changed = true;
    });
    if (!changed) return prev;
    current = { ...prev, ...patch };
    listeners.forEach((fn) => fn(current, prev));
    return current;
  };

  return {
    get,
    subscribe,
    set,
    setMode: (mode: Mode) => set({ mode }),
    setScene: (activeScene: Scene) => set({ activeScene }),
    setProgress: (progress: number) =>
      set({ progress: Math.max(0, Math.min(1, progress)) }),
    setTheme: (theme: Theme) => set({ theme }),
    toggleTheme: (): Theme => {
      const next: Theme = current.theme === 'light' ? 'dark' : 'light';
      set({ theme: next });
      return next;
    },
  };
}

export const store = createStore();
export type Store = ReturnType<typeof createStore>;

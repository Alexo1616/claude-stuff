import { createContext, useContext } from 'react';

export interface UiApi {
  /** Fokusmodus während einer Übung: Navigation wird ausgeblendet. */
  setFocusMode: (on: boolean) => void;
  navigate: (route: Route) => void;
}

export type Route = 'practice' | 'texts' | 'stats' | 'settings';

export const UiContext = createContext<UiApi>({
  setFocusMode: () => undefined,
  navigate: () => undefined,
});

export function useUi(): UiApi {
  return useContext(UiContext);
}

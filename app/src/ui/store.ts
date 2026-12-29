import { createContext, useContext } from 'react';
import type { AppEvent, NewEvent, Settings } from '../core/events';
import type { VoiceState } from '../audio/speech';

export interface Store {
  events: AppEvent[];
  settings: Settings;
  today: string;
  voice: VoiceState;
  lastExport: number | null;
  add: (...events: NewEvent[]) => void;
  setSettings: (patch: Partial<Settings>) => void;
  markExported: (t: number) => void;
  reload: () => Promise<void>;
}

export const StoreContext = createContext<Store | null>(null);

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('StoreContext がありません');
  return store;
}

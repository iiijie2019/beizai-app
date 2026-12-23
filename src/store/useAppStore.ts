import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ChatMessage, TrackRecord, CameraPreset, UserProfile, TripRequirement } from '../types';

const KEYS = {
  tracks: '@beizai:tracks',
  presets: '@beizai:presets',
  profile: '@beizai:profile',
  messages: '@beizai:messages',
};

const DEFAULT_PROFILE: UserProfile = {
  name: '背仔熊用户',
  signature: '每一步，都是新的风景。',
};

interface AppState {
  // 聊天
  messages: ChatMessage[];
  requirement: TripRequirement;
  loading: boolean;
  addMessage: (m: ChatMessage) => void;
  setMessages: (m: ChatMessage[]) => void;
  updateRequirement: (r: Partial<TripRequirement>) => void;
  resetRequirement: () => void;
  setLoading: (v: boolean) => void;
  persistMessages: () => Promise<void>;

  // 轨迹
  tracks: TrackRecord[];
  addTrack: (t: TrackRecord) => void;
  removeTrack: (id: string) => void;
  loadTracks: () => Promise<void>;

  // 预设
  presets: CameraPreset[];
  addPreset: (p: CameraPreset) => void;
  updatePreset: (id: string, patch: Partial<CameraPreset>) => void;
  removePreset: (id: string) => void;
  loadPresets: () => Promise<void>;

  // 用户
  profile: UserProfile;
  updateProfile: (p: Partial<UserProfile>) => void;
  loadProfile: () => Promise<void>;

  // 全局轻提示
  toast: string | null;
  showToast: (text: string, duration?: number) => void;
  hideToast: () => void;
}

async function save(key: string, value: any) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('存储失败', key, e);
  }
}
async function read<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const useAppStore = create<AppState>((set, get) => ({
  messages: [],
  requirement: {},
  loading: false,
  tracks: [],
  presets: [],
  profile: DEFAULT_PROFILE,
  toast: null,

  showToast: (text, duration = 2200) => {
    set({ toast: text });
    const prev = (globalThis as any).__beizaiToastTimer;
    if (prev) clearTimeout(prev);
    (globalThis as any).__beizaiToastTimer = setTimeout(() => set({ toast: null }), duration);
  },
  hideToast: () => set({ toast: null }),

  addMessage: (m) => {
    set((s) => ({ messages: [...s.messages, m] }));
    get().persistMessages();
  },
  setMessages: (messages) => set({ messages }),
  updateRequirement: (r) => set((s) => ({ requirement: { ...s.requirement, ...r } })),
  resetRequirement: () => set({ requirement: {} }),
  setLoading: (loading) => set({ loading }),
  persistMessages: () => save(KEYS.messages, get().messages),

  addTrack: (t) => {
    set((s) => ({ tracks: [t, ...s.tracks] }));
    save(KEYS.tracks, get().tracks);
  },
  removeTrack: (id) => {
    set((s) => ({ tracks: s.tracks.filter((t) => t.id !== id) }));
    save(KEYS.tracks, get().tracks);
  },
  loadTracks: async () => set({ tracks: await read(KEYS.tracks, []) }),

  addPreset: (p) => {
    set((s) => ({ presets: [p, ...s.presets] }));
    save(KEYS.presets, get().presets);
  },
  updatePreset: (id, patch) => {
    set((s) => ({ presets: s.presets.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
    save(KEYS.presets, get().presets);
  },
  removePreset: (id) => {
    set((s) => ({ presets: s.presets.filter((p) => p.id !== id) }));
    save(KEYS.presets, get().presets);
  },
  loadPresets: async () => set({ presets: await read(KEYS.presets, []) }),

  updateProfile: (p) => {
    set((s) => ({ profile: { ...s.profile, ...p } }));
    save(KEYS.profile, get().profile);
  },
  loadProfile: async () => set({ profile: await read(KEYS.profile, DEFAULT_PROFILE) }),
}));

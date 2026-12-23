import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ChatMessage, TrackRecord, CameraPreset, UserProfile, TripRequirement } from '../types';

const KEYS = {
  conversations: '@beizai:conversations',
  activeConversationId: '@beizai:activeConversationId',
  tracks: '@beizai:tracks',
  presets: '@beizai:presets',
  profile: '@beizai:profile',
  legacyMessages: '@beizai:messages',
};

const DEFAULT_PROFILE: UserProfile = {
  name: '背仔熊用户',
  signature: '每一步，都是新的风景。',
};

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  requirement: TripRequirement;
  createdAt: number;
  updatedAt: number;
}

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

function titleFromMessages(messages: ChatMessage[]): string {
  const firstUser = messages.find((m) => m.role === 'user');
  const text = String((firstUser?.payload as any)?.text || '').replace(/（已选择）$/, '').trim();
  if (!text) return '新对话';
  return text.length > 22 ? `${text.slice(0, 22)}…` : text;
}

function makeConversation(messages: ChatMessage[] = [], requirement: TripRequirement = {}): Conversation {
  const now = Date.now();
  return {
    id: uid(),
    title: titleFromMessages(messages),
    messages,
    requirement,
    createdAt: now,
    updatedAt: now,
  };
}

interface AppState {
  // 聊天（当前会话镜像 + 历史会话列表）
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: ChatMessage[];
  requirement: TripRequirement;
  loading: boolean;
  addMessage: (m: ChatMessage) => void;
  setMessages: (m: ChatMessage[]) => void;
  updateRequirement: (r: Partial<TripRequirement>) => void;
  resetRequirement: () => void;
  setLoading: (v: boolean) => void;
  persistMessages: () => Promise<void>;
  loadMessages: () => Promise<void>;
  newConversation: () => void;
  switchConversation: (id: string) => void;
  deleteConversation: (id: string) => void;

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

export const useAppStore = create<AppState>((set, get) => {
  /** 把当前会话列表落盘，并同步刷新当前会话镜像 */
  const commitConversations = (conversations: Conversation[], activeId: string | null) => {
    const active = conversations.find((c) => c.id === activeId) || conversations[0] || null;
    set({
      conversations,
      activeConversationId: active?.id || null,
      messages: active?.messages || [],
      requirement: active?.requirement || {},
    });
    save(KEYS.conversations, conversations);
    save(KEYS.activeConversationId, active?.id || '');
  };

  /** 修改当前会话并落盘 */
  const patchActive = (patch: (c: Conversation) => Conversation) => {
    const { conversations, activeConversationId } = get();
    let targetId = activeConversationId;
    let list = conversations;
    if (!targetId || !list.some((c) => c.id === targetId)) {
      const created = makeConversation();
      list = [created, ...list];
      targetId = created.id;
    }
    const next = list.map((c) => (c.id === targetId ? { ...patch(c), updatedAt: Date.now() } : c));
    commitConversations(next, targetId);
  };

  return {
    conversations: [],
    activeConversationId: null,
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
      patchActive((c) => {
        const messages = [...c.messages, m];
        return {
          ...c,
          messages,
          title: c.title === '新对话' ? titleFromMessages(messages) : c.title,
        };
      });
    },
    setMessages: (messages) => {
      patchActive((c) => ({ ...c, messages, title: titleFromMessages(messages) }));
    },
    updateRequirement: (r) => {
      patchActive((c) => ({ ...c, requirement: { ...c.requirement, ...r } }));
    },
    resetRequirement: () => {
      patchActive((c) => ({ ...c, requirement: {} }));
    },
    setLoading: (loading) => set({ loading }),
    persistMessages: async () => {
      await save(KEYS.conversations, get().conversations);
    },

    loadMessages: async () => {
      let list = await read<Conversation[]>(KEYS.conversations, []);
      // 兼容旧版单一 @beizai:messages 数据，自动迁移成一条历史会话
      if (!list.length) {
        const legacy = await read<ChatMessage[]>(KEYS.legacyMessages, []);
        if (legacy.length) list = [makeConversation(legacy, {})];
      }
      list = list
        .filter((c) => c && Array.isArray(c.messages))
        .map((c) => ({
          ...c,
          title: c.title || titleFromMessages(c.messages),
          requirement: c.requirement || {},
          updatedAt: c.updatedAt || c.createdAt || Date.now(),
        }))
        .sort((a, b) => b.updatedAt - a.updatedAt);

      const savedId = await read<string>(KEYS.activeConversationId, '');
      const activeId = list.some((c) => c.id === savedId) ? savedId : list[0]?.id || null;
      if (!list.length) {
        list = [makeConversation()];
      }
      commitConversations(list, activeId && list.some((c) => c.id === activeId) ? activeId : list[0].id);
    },

    newConversation: () => {
      const list = get().conversations;
      const created = makeConversation();
      commitConversations([created, ...list], created.id);
    },
    switchConversation: (id) => {
      commitConversations(get().conversations, id);
    },
    deleteConversation: (id) => {
      let list = get().conversations.filter((c) => c.id !== id);
      if (!list.length) list = [makeConversation()];
      const activeId = get().activeConversationId === id ? list[0].id : get().activeConversationId;
      commitConversations(list, activeId);
    },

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
  };
});

import { create } from 'zustand';
import { fetchUserLibraryWithUsage } from '../services/storage';

const TRIAL_LIMIT = 10;

const defaultUsage = {
  total_images: 0,
  limit: TRIAL_LIMIT,
  remaining: TRIAL_LIMIT,
};

export const useStudioStore = create((set, get) => ({
  userId: null,
  items: [],
  usage: defaultUsage,
  loaded: false,
  loading: false,
  error: '',

  fetchStudioData: async (userId, force = false) => {
    if (!userId) {
      set({
        userId: null,
        items: [],
        usage: defaultUsage,
        loaded: true,
        loading: false,
        error: '',
      });
      return;
    }

    const state = get();
    if (!force && state.loaded && state.userId === userId) {
      return;
    }
    if (state.loading && state.userId === userId) {
      return;
    }

    set({ loading: true, error: '', userId });
    try {
      const data = await fetchUserLibraryWithUsage(userId);
      set({
        items: data?.items || [],
        usage: data?.usage || defaultUsage,
        loaded: true,
        loading: false,
      });
    } catch (err) {
      set({
        loading: false,
        error: err?.message || 'Could not load studio data.',
      });
    }
  },

  addGeneratedItem: (savedRecord) => {
    set((state) => {
      const nextUsed =
        savedRecord?.usage?.total_images ?? (state.usage?.total_images ?? 0) + 1;
      const nextUsage = {
        total_images: nextUsed,
        limit: TRIAL_LIMIT,
        remaining: Math.max(0, TRIAL_LIMIT - nextUsed),
      };
      const hasNewItem = savedRecord?.id && savedRecord?.image_url;
      return {
        items: hasNewItem ? [savedRecord, ...state.items] : state.items,
        usage: nextUsage,
      };
    });
  },

  removeItem: (itemId) => {
    set((state) => ({
      items: state.items.filter((i) => i.id !== itemId),
    }));
  },

  setTrialUsed: (totalImages) => {
    set({
      usage: {
        total_images: totalImages,
        limit: TRIAL_LIMIT,
        remaining: Math.max(0, TRIAL_LIMIT - totalImages),
      },
    });
  },

  reset: () => {
    set({
      userId: null,
      items: [],
      usage: defaultUsage,
      loaded: false,
      loading: false,
      error: '',
    });
  },
}));

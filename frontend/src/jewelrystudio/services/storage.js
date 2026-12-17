const AUTH_API_URL = (process.env.NEXT_PUBLIC_AUTH_API_URL || 'http://localhost:4000').replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'zaviq_auth_token';

function getAccessToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export async function checkTrialLimit(userId) {
  const token = getAccessToken();
  if (!token || !userId) {
    return { allowed: true, usage: { total_images: 0, limit: 10, remaining: 10 } };
  }

  try {
    const resp = await fetch(`${AUTH_API_URL}/api/jewelry`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action: 'check_limit' }),
    });

    const json = await resp.json().catch(() => ({}));
    if (resp.status === 403) {
      return {
        allowed: false,
        message: json.error?.message || 'Trial limit reached. Contact us for more generations.',
        usage: json.usage || { total_images: 10, limit: 10, remaining: 0 },
      };
    }
    if (resp.ok) {
      return { allowed: true, usage: json.usage };
    }
  } catch {
    // Fallback below
  }

  return { allowed: true, usage: { total_images: 0, limit: 10, remaining: 10 } };
}

export async function trackImageUsage({ userId, costInr = 3.6, costUsd = 0.043 }) {
  const token = getAccessToken();
  if (!token || !userId) return null;

  try {
    const resp = await fetch(`${AUTH_API_URL}/api/jewelry`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: 'track_usage',
        costInr,
        costUsd,
      }),
    });
    if (resp.ok) {
      const json = await resp.json();
      return json.usage;
    }
  } catch {
    return null;
  }

  return null;
}

export async function saveJewelryToLibrary({
  userId,
  imageDataUrl,
  qualityTier,
  backgroundType,
  costInr = 3.6,
  costUsd = 0.043,
}) {
  const token = getAccessToken();
  if (!token || !userId) {
    throw new Error('Authentication required.');
  }

  const uploadResp = await fetch(`${AUTH_API_URL}/api/jewelry/upload`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ imageDataUrl }),
  });

  const uploadJson = await uploadResp.json().catch(() => ({}));
  if (!uploadResp.ok || !uploadJson.imageUrl) {
    throw new Error(uploadJson.error?.message || 'Failed to upload image.');
  }

  const resp = await fetch(`${AUTH_API_URL}/api/jewelry`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      imageUrl: uploadJson.imageUrl,
      storagePath: uploadJson.storagePath,
      qualityTier,
      backgroundType,
      costInr,
      costUsd,
    }),
  });

  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(json.error?.message || 'Failed to save item');
  }

  return { ...json.item, usage: json.usage };
}

export async function fetchUserLibraryWithUsage(userId) {
  const token = getAccessToken();
  if (!token || !userId) {
    return {
      items: [],
      usage: { total_images: 0, limit: 10, remaining: 10, total_spend_inr: 0, total_spend_usd: 0 },
    };
  }

  try {
    const resp = await fetch(`${AUTH_API_URL}/api/jewelry`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (resp.ok) {
      const json = await resp.json();
      return {
        items: json.items || [],
        usage: json.usage || { total_images: 0, limit: 10, remaining: 10, total_spend_inr: 0, total_spend_usd: 0 },
      };
    }
  } catch {
    // Return empty fallback
  }

  return {
    items: [],
    usage: { total_images: 0, limit: 10, remaining: 10, total_spend_inr: 0, total_spend_usd: 0 },
  };
}

export async function deleteJewelryItem(item) {
  const token = getAccessToken();
  if (!token || !item?.id) return;

  const params = new URLSearchParams({ id: item.id });
  if (item.storage_path) {
    params.set('storagePath', item.storage_path);
  }

  const resp = await fetch(`${AUTH_API_URL}/api/jewelry?${params.toString()}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!resp.ok) {
    const json = await resp.json().catch(() => ({}));
    throw new Error(json.error?.message || 'Failed to delete item');
  }
}

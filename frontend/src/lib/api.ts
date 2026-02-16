const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

interface RequestOptions {
  method?: string;
  body?: any;
  token?: string;
}

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, token } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: "Request failed" }));
    throw new Error(error.message || "Request failed");
  }

  return res.json();
}

// Auth
export const auth = {
  register: (email: string, password: string, role: string) =>
    request<{ token: string; user: any }>("/auth/register", {
      method: "POST",
      body: { email, password, role },
    }),

  login: (email: string, password: string) =>
    request<{ token: string; user: any }>("/auth/login", {
      method: "POST",
      body: { email, password },
    }),

  me: (token: string) => request<any>("/auth/me", { token }),
};

// Creator
export const creator = {
  apply: (token: string) =>
    request<any>("/creator/apply", { method: "POST", token }),

  getStatus: (token: string) => request<any>("/creator/status", { token }),

  getProfile: (token: string) => request<any>("/creator/profile", { token }),

  updateProfile: (token: string, data: any) =>
    request<any>("/creator/profile", { method: "PUT", body: data, token }),

  getById: (creatorId: string) => request<any>(`/creator/${creatorId}`),

  getAll: () => request<any[]>("/creator"),

  simulateVerification: (token: string, approved: boolean) =>
    request<any>("/creator/simulate-verification", {
      method: "POST",
      body: { approved },
      token,
    }),
};

// Posts
export const posts = {
  // Get personalized feed - posts from subscribed creators
  getFeed: (token: string) => request<any[]>("/posts/feed", { token }),

  // Get discover feed - all posts from approved creators
  getDiscover: (token: string) => request<any[]>("/posts/discover", { token }),

  // Get my posts (creator only)
  getMyPosts: (token: string) => request<any[]>("/posts/my", { token }),

  // Legacy - get all posts
  getAll: (token: string) => request<any[]>("/posts", { token }),

  getById: (id: string, token: string) => request<any>(`/posts/${id}`, { token }),

  getByCreator: (creatorId: string, token: string) =>
    request<any[]>(`/posts/creator/${creatorId}`, { token }),

  create: async (token: string, formData: FormData) => {
    const res = await fetch(`${API_BASE}/posts`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ message: "Failed to create post" }));
      throw new Error(error.message);
    }
    return res.json();
  },
};

// Payments
export const payments = {
  subscribe: (token: string, creatorId: string) =>
    request<any>("/payment/subscribe", {
      method: "POST",
      body: { creatorId },
      token,
    }),

  unlockPPV: (token: string, postId: string) =>
    request<any>("/payment/ppv/unlock", {
      method: "POST",
      body: { postId },
      token,
    }),

  getSubscriptionStatus: (token: string, creatorId: string) =>
    request<any>(`/payment/subscription/${creatorId}`, { token }),

  getSubscriptions: (token: string) =>
    request<any[]>("/payment/subscriptions", { token }),

  getTransactions: (token: string) =>
    request<any[]>("/payment/transactions", { token }),
};

// Admin
export const admin = {
  getUsers: (token: string) => request<any[]>("/admin/users", { token }),

  getCreators: (token: string) => request<any[]>("/admin/creators", { token }),

  getPosts: (token: string) => request<any[]>("/admin/posts", { token }),

  getTransactions: (token: string) =>
    request<any[]>("/admin/transactions", { token }),

  getStats: (token: string) => request<any>("/admin/stats", { token }),

  approveCreator: (token: string, userId: string) =>
    request<any>(`/admin/creators/${userId}/approve`, { method: "POST", token }),

  rejectCreator: (token: string, userId: string) =>
    request<any>(`/admin/creators/${userId}/reject`, { method: "POST", token }),

  disableCreator: (token: string, userId: string) =>
    request<any>(`/admin/creators/${userId}/disable`, { method: "POST", token }),

  enableCreator: (token: string, userId: string) =>
    request<any>(`/admin/creators/${userId}/enable`, { method: "POST", token }),

  disablePost: (token: string, postId: string) =>
    request<any>(`/admin/posts/${postId}/disable`, { method: "POST", token }),

  enablePost: (token: string, postId: string) =>
    request<any>(`/admin/posts/${postId}/enable`, { method: "POST", token }),
};

export default { auth, creator, posts, payments, admin };


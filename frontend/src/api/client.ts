import { apiBaseUrl } from "../config";
import {
  emptyFilters,
  type Category,
  type Filters,
  type Post,
  type Status,
  type User,
} from "../data";
import {
  postFromApi,
  categoryFromApi,
  CATEGORY_TO_API,
  TYPE_TO_API,
  postToApi,
  userFromApi,
  STATUS_TO_API,
  type ApiPost,
  type ApiUser,
} from "./contract";

export type Terms = {
  version: string;
  title: string;
  text: string;
  isDraft: boolean;
  adminName: string;
  contact: string;
};
export type Session = {
  user: User | null;
  needsTermsAcceptance: boolean;
  termsVersion: string;
};
export type CodeChallenge = {
  challengeId: string;
  expiresAt: string;
  resendAfterSeconds: number;
  developmentCode: string | null;
};
export type PostScope = "public" | "mine" | "saved";
export type PostPage = {
  total: number;
  page: number;
  pageSize: number;
  items: Post[];
};
export type PostStats = {
  total: number;
  activeTotal: number;
  categories: Partial<Record<Category, number>>;
};
export type PostQuery = {
  filters?: Filters;
  sort?: string;
  page?: number;
  pageSize?: number;
  scope?: PostScope;
};
export type PageResult<T> = { items: T[]; hasMore: boolean };
export type Message = {
  messageId: number;
  senderId: number;
  senderName: string;
  text: string;
  createdAt: string;
};
export type Conversation = {
  conversationId: number;
  post: Post;
  partnerId: number;
  partnerName: string;
  lastMessage: string | null;
  updatedAt: string;
};
export type Report = {
  id: number;
  postId: number;
  postTitle: string;
  author: string;
  reason: string;
  details: string;
  status: "Pending" | "Resolved" | "Rejected";
  moderatorNote: string;
  createdAt: string;
};
export type AuditLog = {
  id: number;
  actor: string;
  action: string;
  target: string;
  createdAt: string;
};
export type SavedSearch = { id: number; title: string; filters: Filters };

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function createApiClient(
  baseUrl = apiBaseUrl,
  request: typeof fetch = fetch,
) {
  const root = baseUrl.replace(/\/$/, "");
  let csrf: string | null = null;
  let csrfRequest: Promise<void> | null = null;
  function errorMessage(body: unknown, status: number) {
    if (body && typeof body === "object") {
      const error = body as {
        message?: string;
        errors?: Record<string, string[]>;
        detail?: string;
        title?: string;
      };
      return (
        error.message ||
        Object.values(error.errors || {})
          .flat()
          .join(" · ") ||
        error.detail ||
        error.title ||
        "Не удалось выполнить действие"
      );
    }
    if (typeof body === "string" && body && !body.startsWith("<")) return body;
    return status === 401
      ? "Войдите в аккаунт"
      : status === 403
        ? "Недостаточно прав для этого действия"
        : "Сервер недоступен. Проверьте, что бэкенд запущен";
  }
  async function send<T>(
    path: string,
    method = "GET",
    body?: unknown,
    signal?: AbortSignal,
  ): Promise<T> {
    if (method !== "GET" && !csrf) {
      csrfRequest ??= session()
        .then(() => undefined)
        .finally(() => {
          csrfRequest = null;
        });
      await csrfRequest;
    }
    let response: Response;
    try {
      response = await request(root + path, {
        method,
        credentials: "include",
        signal,
        headers: {
          Accept: "application/json",
          ...(method !== "GET" ? { "X-CSRF-TOKEN": csrf! } : {}),
          ...(body !== undefined && !(body instanceof FormData)
            ? { "Content-Type": "application/json" }
            : {}),
        },
        ...(body !== undefined
          ? { body: body instanceof FormData ? body : JSON.stringify(body) }
          : {}),
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError")
        throw error;
      throw new ApiError(
        "Не удалось связаться с сервером. Проверьте подключение и запуск бэкенда",
        0,
      );
    }
    if (response.status === 413 && body instanceof FormData) {
      throw new ApiError(
        "Сервер отклонил общий размер загрузки. Попробуйте прикрепить меньше фотографий",
        response.status,
      );
    }
    const text = await response.text();
    let value: unknown;
    try {
      value = text ? JSON.parse(text) : null;
    } catch {
      throw new ApiError(
        "Сервер вернул неверный ответ. Проверьте адрес API",
        response.status,
      );
    }
    if (!response.ok) {
      if (response.status === 401) {
        csrf = null;
        if (typeof window !== "undefined")
          window.dispatchEvent(new Event("mai-auth-required"));
      }
      throw new ApiError(errorMessage(value, response.status), response.status);
    }
    return value as T;
  }
  function post(value: ApiPost) {
    return postFromApi(value, root);
  }
  async function session(): Promise<Session> {
    const value = await send<{
      user: ApiUser | null;
      csrfToken: string;
      needsTermsAcceptance: boolean;
      termsVersion: string;
    }>("/api/Auth/Session");
    csrf = value.csrfToken;
    return { ...value, user: value.user ? userFromApi(value.user) : null };
  }
  async function finishAuth(path: string, body: unknown) {
    await send(path, "POST", body);
    csrf = null;
    const current = await session();
    if (!current.user)
      throw new ApiError("Не удалось сохранить вход в аккаунт", 401);
    return current.user;
  }
  return {
    session,
    terms: () => send<Terms>("/api/Legal/Terms"),
    requestCode: (
      email: string,
      userName: string,
      purpose: "Register" | "ResetPassword",
    ) =>
      send<CodeChallenge>("/api/Auth/RequestCode", "POST", {
        email,
        userName,
        purpose,
      }),
    verifyCode: (email: string, challengeId: string, code: string) =>
      send<{ ticket: string }>("/api/Auth/VerifyCode", "POST", {
        email,
        challengeId,
        code,
      }),
    completeRegistration: (
      email: string,
      ticket: string,
      password: string,
      termsVersion: string,
      reset = false,
    ) =>
      finishAuth(
        reset ? "/api/Auth/ResetPassword" : "/api/Auth/CompleteRegistration",
        { email, ticket, password, termsVersion, acceptTerms: true },
      ),
    login: (email: string, password: string) =>
      finishAuth("/api/Auth/Login", { email, password }),
    async logout() {
      await send("/api/Auth/Logout", "POST");
      csrf = null;
    },
    async acceptTerms(version: string) {
      await send("/api/Auth/AcceptTerms", "POST", {
        acceptTerms: true,
        version,
      });
      csrf = null;
      return session();
    },
    async getPosts(
      {
        filters = emptyFilters,
        sort = "new",
        page = 1,
        pageSize = 6,
        scope = "public",
      }: PostQuery = {},
      signal?: AbortSignal,
    ): Promise<PostPage> {
      const query = new URLSearchParams({
        Page: String(page),
        PageSize: String(pageSize),
        scope,
        type_sort: sort === "old" ? "increase" : "decrease",
      });
      if (filters.query.trim()) query.set("search", filters.query.trim());
      if (filters.type === "lost" || filters.type === "found")
        query.set("type", TYPE_TO_API[filters.type]);
      if (filters.category)
        query.set("category", CATEGORY_TO_API[filters.category as Category]);
      if (filters.building) query.set("building", filters.building);
      if (filters.floor) query.set("floor", filters.floor);
      if (filters.activeOnly) query.set("status", "active");
      if (filters.period)
        query.set(
          "period",
          (
            { "1": "today", "7": "week", "30": "month" } as Record<
              string,
              string
            >
          )[filters.period] || "all",
        );
      const result = await send<{
        total: number;
        page: number;
        pageSize: number;
        items: ApiPost[];
      }>(`/api/Post/GetPosts?${query}`, "GET", undefined, signal);
      if (
        !result ||
        !Array.isArray(result.items) ||
        !Number.isInteger(result.total) ||
        !Number.isInteger(result.page) ||
        !Number.isInteger(result.pageSize)
      )
        throw new ApiError(
          "Сервер вернул некорректную страницу объявлений",
          502,
        );
      return { ...result, items: result.items.map(post) };
    },
    async postStats(
      scope: PostScope = "public",
      signal?: AbortSignal,
    ): Promise<PostStats> {
      const result = await send<{
        total: number;
        activeTotal: number;
        categories: { category: string; count: number }[];
      }>(`/api/Post/Stats?scope=${scope}`, "GET", undefined, signal);
      return {
        ...result,
        categories: Object.fromEntries(
          result.categories.map((item) => [
            categoryFromApi(item.category),
            item.count,
          ]),
        ),
      };
    },
    async matches(id: string, signal?: AbortSignal) {
      return (
        await send<ApiPost[]>(
          `/api/Post/Matches?id=${encodeURIComponent(id)}`,
          "GET",
          undefined,
          signal,
        )
      ).map(post);
    },
    async mine() {
      return (await send<ApiPost[]>("/api/Post/Mine")).map(post);
    },
    async getPost(id: string) {
      return post(
        await send<ApiPost>(`/api/Post/GetPost?id=${encodeURIComponent(id)}`),
      );
    },
    contacts: (id: string) =>
      send<{ email: string; phone: string | null; telegram: string | null }>(
        `/api/Post/GetPostCreator?id=${encodeURIComponent(id)}`,
      ),
    async savePost(draft: Post, files: File[], existing: boolean) {
      const body = new FormData();
      body.append("data", JSON.stringify(postToApi(draft)));
      files.forEach((file) => body.append("files", file, file.name));
      return post(
        await send<ApiPost>(
          "/api/Post/Publish" +
            (existing ? `?id=${encodeURIComponent(draft.id)}` : ""),
          "POST",
          body,
        ),
      );
    },
    async changeStatus(id: string, status: Status) {
      return post(
        await send<ApiPost>(
          `/api/Post/ChangePostStatus?id=${encodeURIComponent(id)}&status=${STATUS_TO_API[status]}`,
          "PUT",
        ),
      );
    },
    deletePost: (id: string) =>
      send<void>(`/api/Post/DeletePost?id=${encodeURIComponent(id)}`, "DELETE"),
    favorites: async () =>
      (await send<number[]>("/api/Personal/Favorites")).map(String),
    favorite: (id: string, saved: boolean) =>
      send<void>(
        `/api/Personal/Favorites/${encodeURIComponent(id)}`,
        saved ? "PUT" : "DELETE",
      ),
    startChat: async (postId: string) =>
      (
        await send<{ conversationId: number }>(
          `/api/Chat/Start?postId=${encodeURIComponent(postId)}`,
          "POST",
        )
      ).conversationId,
    async conversations(page = 0) {
      const value = await send<
        PageResult<Omit<Conversation, "post"> & { post: ApiPost }>
      >(`/api/Chat/Conversations?page=${page}`);
      return {
        ...value,
        items: value.items.map((item) => ({ ...item, post: post(item.post) })),
      };
    },
    messages: (id: number, before?: number) =>
      send<PageResult<Message>>(
        `/api/Chat/Messages?conversationId=${id}${before ? `&beforeId=${before}` : ""}`,
      ),
    sendMessage: (id: number, text: string) =>
      send<Message>(`/api/Chat/Messages?conversationId=${id}`, "POST", {
        text,
      }),
    report: (postId: string, reason: string, details: string) =>
      send("/api/Reports", "POST", { postId: Number(postId), reason, details }),
    searches: () => send<SavedSearch[]>("/api/Personal/Searches"),
    saveSearch: (title: string, filters: Filters) =>
      send<SavedSearch>("/api/Personal/Searches", "POST", { title, filters }),
    deleteSearch: (id: number) =>
      send<void>(`/api/Personal/Searches/${id}`, "DELETE"),
    moderationSummary: () =>
      send<{ posts: number; pendingReports: number; logs: number }>(
        "/api/Moderation/Summary",
      ),
    async moderationPosts(page = 0) {
      const result = await send<PageResult<ApiPost>>(
        `/api/Moderation/Posts?page=${page}`,
      );
      return { ...result, items: result.items.map(post) };
    },
    moderationReports: (page = 0) =>
      send<PageResult<Report>>(`/api/Moderation/Reports?page=${page}`),
    moderationLogs: (page = 0) =>
      send<PageResult<AuditLog>>(`/api/Moderation/Logs?page=${page}`),
    visibility: (id: string, isHidden: boolean, reason: string) =>
      send(`/api/Moderation/Posts/${id}/Visibility`, "PUT", {
        isHidden,
        reason,
      }),
    resolveReport: (
      id: number,
      status: "Resolved" | "Rejected",
      note: string,
    ) => send(`/api/Moderation/Reports/${id}`, "PUT", { status, note }),
    async exportExcel() {
      const response = await request(root + "/api/Moderation/Export", {
        credentials: "include",
      });
      if (!response.ok)
        throw new ApiError("Не удалось выгрузить отчёт", response.status);
      return response.blob();
    },
  };
}
export const api = createApiClient();

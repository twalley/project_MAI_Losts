import type { Post, Status } from "../data.ts";
import {
  numericId,
  postFromApi,
  postToApi,
  TYPE_TO_API,
  STATUS_TO_API,
  CATEGORY_TO_API,
  type ApiPost,
  type ApiUser,
} from "./contract.ts";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
function errorText(body: unknown, status: number) {
  if (typeof body === "string" && body.trim() && !body.trim().startsWith("<"))
    return body;
  if (body && typeof body === "object") {
    const value = body as {
      errors?: Record<string, string[]>;
      detail?: string;
      title?: string;
    };
    const errors = Object.values(value.errors || {})
      .flat()
      .join(" · ");
    if (errors || value.detail || value.title)
      return errors || value.detail || value.title!;
  }
  return status === 401
    ? "Войдите в аккаунт"
    : status === 403
      ? "Недостаточно прав для этого действия"
      : "Не удалось получить данные. Попробуйте ещё раз";
}
export function createApiClient(
  baseUrl: string,
  request: typeof fetch = fetch,
) {
  const url = new URL(baseUrl);
  if (!["https:", "http:"].includes(url.protocol))
    throw new Error("Некорректный адрес API");
  const root = url.href.replace(/\/$/, "");
  async function send(
    path: string,
    options: {
      method?: "GET" | "POST" | "PUT";
      body?: unknown;
      signal?: AbortSignal;
    } = {},
  ): Promise<unknown> {
    const { method = "GET", body, signal } = options;
    const response = await request(`${root}${path}`, {
      method,
      credentials: "include",
      signal,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const text = await response.text();
    let value: unknown;
    try {
      value = text ? JSON.parse(text) : null;
    } catch {
      value = text;
    }
    if (!response.ok)
      throw new ApiError(errorText(value, response.status), response.status);
    return value;
  }
  return {
    async createPost(post: Post, actorId: string) {
      const body = { ...postToApi(post), postedUserId: numericId(actorId) };
      const value = (await send("/api/Post/CreatePost", {
        method: "POST",
        body,
      })) as {
        postId: number;
      };
      return String(numericId(value.postId));
    },
    async updatePost(previous: Post, next: Post) {
      const id = numericId(previous.id);
      if (previous.id !== next.id)
        throw new Error("Нельзя изменить ID объявления");
      const before = postToApi(previous),
        after = postToApi(next);
      const changes: string[] = [];
      for (const [field, option] of [
        ["title", "Title"],
        ["postContent", "PostContent"],
        ["location", "Location"],
        ["imageUrl", "ImageUrl"],
        ["storageLocation", "StorageLocation"],
      ] as const) {
        if (before[field] === after[field]) continue;
        if (after[field] === null)
          throw new Error(
            "API пока не поддерживает очистку этого поля. Другие изменения не отправлены",
          );
        changes.push(
          `/api/Post/ChangePost?${new URLSearchParams({ id: String(id), option, new_opt: after[field]! })}`,
        );
      }
      if (previous.type !== next.type)
        changes.push(
          `/api/Post/ChangePostsType?${new URLSearchParams({ id: String(id), type: TYPE_TO_API[next.type] })}`,
        );
      if (previous.category !== next.category)
        changes.push(
          `/api/Post/ChangePostCategory?${new URLSearchParams({ id: String(id), category: CATEGORY_TO_API[next.category] })}`,
        );
      if (previous.status !== next.status)
        changes.push(
          `/api/Post/ChangePostStatus?${new URLSearchParams({ id: String(id), status: STATUS_TO_API[next.status] })}`,
        );
      if (before.lostOrFoundAt !== after.lostOrFoundAt)
        changes.push(
          `/api/Post/ChangePostDate?${new URLSearchParams({ id: String(id), at: after.lostOrFoundAt })}`,
        );
      let sent = 0;
      for (const path of changes) {
        try {
          await send(path, { method: "PUT" });
          sent++;
        } catch (error) {
          if (sent)
            throw new ApiError(
              "Часть изменений могла сохраниться. Обновите объявление перед повторной попыткой",
              error instanceof ApiError ? error.status : 0,
            );
          throw error;
        }
      }
    },
    async changeStatus(id: string, status: Status) {
      await send(
        `/api/Post/ChangePostStatus?${new URLSearchParams({ id: String(numericId(id)), status: STATUS_TO_API[status] })}`,
        { method: "PUT" },
      );
    },
    async getPosts(signal?: AbortSignal) {
      const values = await send("/api/Post/GetPosts", { signal });
      if (!Array.isArray(values))
        throw new ApiError("Сервер вернул некорректный список объявлений", 502);
      return (values as ApiPost[]).map(postFromApi);
    },
    async getPost(id: string, signal?: AbortSignal) {
      return postFromApi(
        (await send(`/api/Post/GetPost?id=${numericId(id)}`, {
          signal,
        })) as ApiPost,
      );
    },
    async getAuthor(postId: string, signal?: AbortSignal) {
      return (await send(`/api/Post/GetPostCreator?id=${numericId(postId)}`, {
        signal,
      })) as ApiUser;
    },
  };
}

import {
  buildings,
  type Category,
  type Post,
  type Status,
  type User,
} from "../data.ts";

export const API_LIMITS = {
  title: 100,
  description: 500,
  name: 20,
  email: 100,
  location: 200,
  imageUrl: 500,
  storageLocation: 200,
} as const;
export const CATEGORY_TO_API: Record<Category, string> = {
  Электроника: "Electronics",
  Документы: "Documents",
  Ключи: "Keys",
  Одежда: "Clothes",
  Сумки: "Bags",
  Другое: "Other",
};
export const TYPE_TO_API = { lost: "Lost", found: "Found" } as const;
export const STATUS_TO_API: Record<Status, string> = {
  active: "Active",
  returned: "Returned",
  closed: "Closed",
};

export type ApiUser = {
  userId: number;
  userName: string;
  email?: string;
  role?: string;
};
export type ApiPost = {
  postId: number;
  postedUserId?: number;
  type: "Lost" | "Found";
  status: "Active" | "Returned" | "Closed";
  title: string;
  postContent: string;
  category: string;
  location: string;
  lostOrFoundAt: string;
  imageUrl?: string | null;
  storageLocation?: string | null;
  createdAt?: string;
};

export function numericId(id: string | number): number {
  const text = String(id);
  if (!/^[1-9]\d*$/.test(text) || !Number.isSafeInteger(Number(text)))
    throw new Error("Сервер не вернул корректный ID");
  return Number(text);
}
export function userFromApi(value: ApiUser): User {
  if (!value.email) throw new Error("В профиле отсутствует почта МАИ");
  return {
    id: String(numericId(value.userId)),
    name: value.userName,
    email: value.email,
    role: value.role === "Admin" ? "admin" : "user",
  };
}
export function locationToApi(
  value: Pick<Post, "building" | "floor" | "room">,
) {
  const result = [
    value.building,
    value.floor === "0"
      ? "территория"
      : value.floor
        ? `${value.floor} этаж`
        : "",
    value.room.trim(),
  ]
    .filter(Boolean)
    .join(" · ");
  if (result.length > API_LIMITS.location)
    throw new Error("Сократите описание места до 200 символов");
  return result;
}
export function locationFromApi(value: string) {
  const [building, floor, ...room] = value.split(" · ");
  if (
    buildings.includes(building) &&
    (floor === "территория" || /^\d{1,2} этаж$/.test(floor || ""))
  ) {
    return {
      building,
      floor: floor === "территория" ? "0" : floor.split(" ")[0],
      room: room.join(" · "),
    };
  }
  return {
    building: buildings.includes(value) ? value : "Другое",
    floor: "",
    room: buildings.includes(value) ? "" : value,
  };
}

export function lostAtToApi(date: string, time: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time))
    throw new Error("Укажите дату и время");
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const local = new Date(Date.UTC(year, month - 1, day, hour, minute));
  if (
    local.getUTCFullYear() !== year ||
    local.getUTCMonth() !== month - 1 ||
    local.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59
  )
    throw new Error("Проверьте дату и время");
  return new Date(local.getTime() - 3 * 3600000).toISOString();
}
export function lostAtFromApi(value: string) {
  const timestamp = Date.parse(
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}Z`,
  );
  if (!Number.isFinite(timestamp))
    throw new Error("Сервер вернул некорректную дату");
  const moscow = new Date(timestamp + 3 * 3600000).toISOString();
  return { date: moscow.slice(0, 10), time: moscow.slice(11, 16) };
}
export function safeImageUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}
export function postFromApi(value: ApiPost): Post {
  const category =
    (Object.keys(CATEGORY_TO_API) as Category[]).find(
      (key) => CATEGORY_TO_API[key] === value.category,
    ) || "Другое";
  const status = (Object.keys(STATUS_TO_API) as Status[]).find(
    (key) => STATUS_TO_API[key] === value.status,
  );
  if (!status || !(value.type === "Lost" || value.type === "Found"))
    throw new Error("Сервер вернул неизвестный тип или статус объявления");
  const image = safeImageUrl(value.imageUrl);
  return {
    id: String(numericId(value.postId)),
    authorId: value.postedUserId ? String(numericId(value.postedUserId)) : "",
    author: "Участник МАИ",
    email: "",
    phone: "",
    telegram: "",
    title: value.title,
    description: value.postContent,
    type: value.type === "Found" ? "found" : "lost",
    category,
    status,
    ...locationFromApi(value.location),
    ...lostAtFromApi(value.lostOrFoundAt),
    images: image ? [image] : [],
    storageLocation: value.storageLocation || "",
    createdAt: value.createdAt || "",
  };
}
export function postToApi(post: Post) {
  if (
    !post.title.trim() ||
    post.title.length > API_LIMITS.title ||
    !post.description.trim() ||
    post.description.length > API_LIMITS.description
  )
    throw new Error(
      "Проверьте название и описание: максимум 100 и 500 символов",
    );
  if (post.images.length > 1)
    throw new Error("Сервер пока поддерживает одно фото по ссылке");
  const imageUrl = safeImageUrl(post.images[0]);
  if (
    post.images.length &&
    (!imageUrl || imageUrl.length > API_LIMITS.imageUrl)
  )
    throw new Error("Для фото нужна HTTPS-ссылка до 500 символов");
  const storageLocation = post.storageLocation?.trim() || null;
  if (storageLocation && storageLocation.length > API_LIMITS.storageLocation)
    throw new Error("Место хранения: максимум 200 символов");
  return {
    type: TYPE_TO_API[post.type],
    title: post.title.trim(),
    postContent: post.description.trim(),
    category: CATEGORY_TO_API[post.category],
    location: locationToApi(post),
    lostOrFoundAt: lostAtToApi(post.date, post.time),
    imageUrl,
    storageLocation,
  };
}
export function comparePublished(a: Post, b: Post, oldest = false) {
  if (!a.createdAt || !b.createdAt) return 0;
  return oldest
    ? a.createdAt.localeCompare(b.createdAt)
    : b.createdAt.localeCompare(a.createdAt);
}

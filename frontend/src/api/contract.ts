import {
  buildings,
  type Category,
  type Post,
  type Status,
  type User,
} from "../data.ts";

export const API_LIMITS = {
  title: 100,
  description: 2000,
  name: 20,
  email: 100,
  location: 200,
  imageUrl: 500,
  storageLocation: 200,
} as const;
export const CATEGORY_TO_API: Record<Category, string> = {
  Электроника: "electronics",
  Документы: "documents",
  Ключи: "keys",
  Одежда: "clothes",
  Аксессуары: "accessories",
  Другое: "other",
};
export const TYPE_TO_API = { lost: "lost", found: "found" } as const;
export const STATUS_TO_API: Record<Status, string> = {
  active: "active",
  returned: "returned",
  closed: "closed",
};

export type ApiUser = {
  userId: number;
  userName: string;
  email?: string;
  role?: string;
  acceptedTermsVersion?: string | null;
  acceptedTermsAt?: string | null;
};
export type ApiPost = {
  postId: number;
  author?: string;
  images?: { imageId: string; url: string }[];
  phone?: string | null;
  telegram?: string | null;
  isHidden?: boolean;
  hiddenReason?: string | null;
  isDeleted?: boolean;
  postedUserId?: number;
  type: "lost" | "found" | "Lost" | "Found";
  status: "active" | "returned" | "closed" | "Active" | "Returned" | "Closed";
  title: string;
  postContent: string;
  category: string;
  location: string;
  lostOrFoundAt: string;
  imageUrl?: string | null;
  storageLocation?: string | null;
  createdAt?: string;
};

export function categoryFromApi(value: string): Category {
  const category =
    value.toLowerCase() === "bags" ? "accessories" : value.toLowerCase();
  return (
    (Object.keys(CATEGORY_TO_API) as Category[]).find(
      (key) => CATEGORY_TO_API[key] === category,
    ) || "Другое"
  );
}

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
    role: value.role?.toLowerCase() === "admin" ? "admin" : "user",
    acceptedTermsVersion: value.acceptedTermsVersion,
    acceptedTermsAt: value.acceptedTermsAt,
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
export function postFromApi(value: ApiPost, mediaBase = ""): Post {
  const category = categoryFromApi(value.category);
  const status = (Object.keys(STATUS_TO_API) as Status[]).find(
    (key) => STATUS_TO_API[key] === value.status.toLowerCase(),
  );
  const type = value.type.toLowerCase();
  if (!status || (type !== "lost" && type !== "found"))
    throw new Error("Сервер вернул неизвестный тип или статус объявления");
  const photos = (value.images || []).filter((image) =>
    /^\/uploads\/[a-f0-9]{32}\.webp$/.test(image.url),
  );
  const image = safeImageUrl(value.imageUrl);
  const media = (path: string) =>
    mediaBase ? new URL(path, mediaBase).href : path;
  return {
    id: String(numericId(value.postId)),
    authorId: value.postedUserId ? String(numericId(value.postedUserId)) : "",
    author: value.author || "Участник МАИ",
    email: "",
    phone: value.phone || "",
    telegram: value.telegram || "",
    title: value.title,
    description: value.postContent,
    type,
    category,
    status,
    ...locationFromApi(value.location),
    ...lostAtFromApi(value.lostOrFoundAt),
    images: photos.length
      ? photos.map((photo) => media(photo.url))
      : image
        ? [image]
        : [],
    photoIds: photos.map((photo) => photo.imageId),
    legacyImageUrl: photos.length ? null : image,
    isHidden: value.isHidden,
    hiddenReason: value.hiddenReason,
    isDeleted: value.isDeleted,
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
      "Проверьте название и описание: максимум 100 и 2000 символов",
    );
  const imageUrl = post.legacyImageUrl
    ? safeImageUrl(post.legacyImageUrl)
    : null;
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
    imageIds: post.photoIds || [],
    phone: post.phone || null,
    telegram: post.telegram || null,
    storageLocation,
  };
}

export const categories = [
  "Электроника",
  "Документы",
  "Ключи",
  "Одежда",
  "Аксессуары",
  "Другое",
] as const;
export type Category = (typeof categories)[number];
export type Status = "active" | "returned" | "closed";
export type Post = {
  id: string;
  type: "lost" | "found";
  title: string;
  category: Category;
  description: string;
  images: string[];
  photoIds?: string[];
  legacyImageUrl?: string | null;
  isHidden?: boolean;
  hiddenReason?: string | null;
  isDeleted?: boolean;
  building: string;
  floor: string;
  room: string;
  storageLocation?: string;
  date: string;
  time: string;
  createdAt: string;
  status: Status;
  authorId: string;
  author: string;
  email: string;
  phone: string;
  telegram: string;
};
export type User = {
  id: string;
  name: string;
  email: string;
  role?: "user" | "admin";
  acceptedTermsVersion?: string | null;
  acceptedTermsAt?: string | null;
};
export const buildings = [
  "ГУК (Главный учебный корпус)",
  "ГАК (Главный административный корпус)",
  "Корпус № 1",
  "Корпус № 2",
  "Корпус № 3",
  "Корпус № 4",
  "Корпус № 7",
  "Корпус № 22",
  "Корпус № 24",
  "Корпус на ул. Оршанская, д. 3",
  "Другое",
];
export const MAX_FLOOR = 7;

export const statusLabels: Record<Status, string> = {
  active: "Активно",
  returned: "Вещь найдена",
  closed: "Закрыто",
};

export function withoutTrailingPeriods(text: string): string {
  return text.replace(/\.+(?=\s*(?:\n|$))/g, "");
}

export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return localDate(date);
}
export type Filters = {
  query: string;
  type: string;
  category: string;
  building: string;
  floor: string;
  period: string;
  activeOnly: boolean;
};
export const emptyFilters: Filters = {
  query: "",
  type: "all",
  category: "",
  building: "",
  floor: "",
  period: "",
  activeOnly: true,
};
export function formatDate(date: string): string {
  if (date === localDate()) return "Сегодня";
  if (date === daysAgo(1)) return "Вчера";
  return new Date(`${date}T12:00:00`).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "short",
  });
}

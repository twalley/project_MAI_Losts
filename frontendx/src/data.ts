export const categories = [
  "Электроника",
  "Документы",
  "Ключи",
  "Одежда",
  "Сумки",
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
export const statusLabels: Record<Status, string> = {
  active: "Активно",
  returned: "Вещь найдена",
  closed: "Закрыто",
};

export function withoutTrailingPeriods(text: string): string {
  return text.replace(/\.+(?=\s*(?:\n|$))/g, "");
}

export function normalizeBuilding(building: string): string {
  if (building === "Главный корпус") return buildings[0];
  return buildings.includes(building) ? building : "Другое";
}

export function migratePosts(posts: Post[]): Post[] {
  const examples = new Map(initialPosts().map((post) => [post.id, post]));
  return posts.map((post) => {
    const example =
      post.authorId === "seed" ? examples.get(post.id) : undefined;
    if (example)
      return {
        ...post,
        images: example.images,
        description: example.description,
        building: example.building,
        category: example.category,
      };
    const building = normalizeBuilding(post.building);
    const room =
      building === "Другое" && post.building !== "Другое"
        ? [post.building, post.room].filter(Boolean).join(" · ")
        : post.room;
    const category =
      String(post.category) === "Аксессуары" ? "Другое" : post.category;
    return { ...post, building, room, category };
  });
}
export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return localDate(date);
}
const common = {
  floor: "1",
  room: "",
  time: "14:30",
  status: "active" as Status,
  authorId: "seed",
  author: "Александр М.",
  email: "student@example.invalid",
  phone: "+7 (000) 000-00-00",
  telegram: "",
  createdAt: new Date().toISOString(),
};
export function initialPosts(): Post[] {
  return [
    {
      ...common,
      id: "headphones",
      type: "found",
      title: "Наушники Sony WH-1000XM4",
      category: "Электроника",
      description:
        "Чёрные беспроводные наушники. Нашёл на скамейке у входа в главный корпус. Хранятся у меня, напишите и расскажите об отличительных деталях, чтобы я мог убедиться, что они ваши",
      images: ["/images/headphones.jpg"],
      building: "ГУК (Главный учебный корпус)",
      floor: "1",
      date: daysAgo(0),
      time: "12:40",
      author: "Александр М.",
    },
    {
      ...common,
      id: "backpack",
      type: "lost",
      title: "Чёрный рюкзак с конспектами",
      category: "Сумки",
      description:
        "Оставила чёрный рюкзак в аудитории после пары. Внутри конспекты по матанализу, пенал и бутылка для воды. На молнии маленький брелок. Буду очень благодарна за помощь!",
      images: ["/images/backpack.jpg"],
      building: "Корпус № 2",
      floor: "3",
      room: "305",
      date: daysAgo(0),
      time: "10:20",
      author: "Мария К.",
    },
    {
      ...common,
      id: "keys",
      type: "found",
      title: "Связка ключей с брелоком",
      category: "Ключи",
      description:
        "Три ключа на металлическом кольце и синий брелок. Нашлись возле лестницы на втором этаже. Владелец сможет описать брелок подробнее",
      images: [],
      building: "Корпус № 1",
      floor: "2",
      date: daysAgo(1),
      time: "16:10",
      author: "Дмитрий П.",
    },
    {
      ...common,
      id: "card",
      type: "found",
      title: "Студенческий билет",
      category: "Документы",
      description:
        "Найден студенческий билет МАИ возле читального зала. Фамилию и номер группы сообщите в личных сообщениях. Фотографию не публикую, чтобы не раскрывать личные данные",
      images: [],
      building: "ГАК (Главный административный корпус)",
      floor: "1",
      date: daysAgo(1),
      time: "13:15",
      author: "Анна С.",
    },
    {
      ...common,
      id: "phone",
      type: "lost",
      title: "iPhone 13 в светлом чехле",
      category: "Электроника",
      description:
        "Потерял телефон после пары, возможно в столовой главного корпуса. Светлый чехол, на экране небольшая царапина. Смогу разблокировать при встрече",
      images: ["/images/phone.jpg"],
      building: "ГУК (Главный учебный корпус)",
      floor: "2",
      date: daysAgo(2),
      time: "15:00",
      author: "Илья В.",
    },
    {
      ...common,
      id: "sweater",
      type: "found",
      title: "Светлая футболка с принтом",
      category: "Одежда",
      description:
        "Светлую футболку с синим принтом оставили в аудитории 312. Сейчас находится на вахте корпуса. Назовите размер и марку, чтобы забрать",
      images: ["/images/sweater.jpg"],
      building: "Корпус № 3",
      floor: "3",
      room: "312",
      date: daysAgo(2),
      time: "17:30",
      author: "Екатерина Л.",
    },
    {
      ...common,
      id: "phone-found",
      type: "found",
      title: "Найден iPhone в белом чехле",
      category: "Электроника",
      description:
        "Телефон нашёлся в столовой, передан на вахту. Экран с небольшой царапиной. Для получения покажите, что можете его разблокировать",
      images: [],
      building: "ГУК (Главный учебный корпус)",
      floor: "2",
      date: daysAgo(1),
      time: "16:00",
      author: "Никита О.",
    },
    {
      ...common,
      id: "watch",
      type: "lost",
      title: "Часы с коричневым ремешком",
      category: "Другое",
      description:
        "Наручные часы с белым циферблатом. Мог оставить в раздевалке. На обороте есть гравировка — смогу назвать её при встрече",
      images: ["/images/watch.jpg"],
      building: "Корпус № 7",
      floor: "1",
      date: daysAgo(4),
      time: "11:00",
      author: "Павел Д.",
    },
    {
      ...common,
      id: "returned",
      type: "found",
      title: "Ключи вернулись к владельцу",
      category: "Ключи",
      description:
        "Спасибо всем за помощь! Владелец нашёл объявление и забрал ключи",
      images: ["/images/keys.svg"],
      building: "ГУК (Главный учебный корпус)",
      date: daysAgo(5),
      status: "returned",
      author: "София Р.",
    },
  ];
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
export function filterPosts(
  posts: Post[],
  filters: Filters,
  now = new Date(),
): Post[] {
  const terms = filters.query
    .trim()
    .toLocaleLowerCase("ru")
    .split(/\s+/)
    .filter(Boolean);
  return posts.filter((post) => {
    const text = `${post.title} ${post.description}`.toLocaleLowerCase("ru");
    const age =
      (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
        Date.parse(`${post.date}T00:00:00Z`)) /
      86400000;
    return (
      terms.every((term) => text.includes(term)) &&
      (filters.type === "all" || post.type === filters.type) &&
      (!filters.category || post.category === filters.category) &&
      (!filters.building || post.building === filters.building) &&
      (!filters.floor || post.floor === filters.floor) &&
      (!filters.activeOnly || post.status === "active") &&
      (!filters.period || (age >= 0 && age < Number(filters.period)))
    );
  });
}
export function findMatches(post: Post, posts: Post[]): Post[] {
  const tokens = post.title
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 2);
  return posts
    .filter(
      (other) =>
        other.id !== post.id &&
        other.type !== post.type &&
        other.status === "active" &&
        other.category === post.category,
    )
    .map((other) => ({
      post: other,
      score:
        tokens.filter((token) => other.title.toLowerCase().includes(token))
          .length *
          3 +
        Number(other.building === post.building) * 2 +
        Number(
          Math.abs(Date.parse(other.date) - Date.parse(post.date)) <
            7 * 86400000,
        ),
    }))
    .filter((item) => item.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => item.post);
}
export function formatDate(date: string): string {
  if (date === localDate()) return "Сегодня";
  if (date === daysAgo(1)) return "Вчера";
  return new Date(`${date}T12:00:00`).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "short",
  });
}

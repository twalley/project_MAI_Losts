import { CalendarClock, Mail, ShieldCheck } from "lucide-react";
export type PlannedKind =
  | "messages"
  | "notifications"
  | "subscribe"
  | "report"
  | "moderation"
  | "photos";
export const plannedFeatures: Record<
  PlannedKind,
  { title: string; text: string; current: string }
> = {
  messages: {
    title: "Чат на сайте",
    text: "Переписка по объявлениям и уведомления о новых сообщениях появятся в следующих обновлениях",
    current:
      "Сейчас можно связаться с автором по почте — откройте контакты в объявлении",
  },
  notifications: {
    title: "Уведомления",
    text: "Здесь будут сообщения из чатов, новые совпадения и напоминания об объявлениях",
    current:
      "Сейчас можно искать вещи в ленте и сохранять объявления в избранное на этом устройстве",
  },
  subscribe: {
    title: "Подписки на поиск",
    text: "Уведомления на почту и в Telegram о подходящих вещах запланированы на следующие обновления",
    current:
      "Поиск, фильтры и похожие объявления уже доступны — сохраните интересующие вещи в избранное",
  },
  report: {
    title: "Жалобы на объявления",
    text: "Отправка жалоб и отслеживание их рассмотрения появятся позже",
    current:
      "Пока не сообщайте незнакомым людям коды, пароли и данные банковских карт",
  },
  moderation: {
    title: "Панель модератора",
    text: "Проверка жалоб, журнал действий и отчёты запланированы на следующие обновления",
    current:
      "Авторы могут редактировать свои объявления и менять их статус в разделе «Мои объявления»",
  },
  photos: {
    title: "Загрузка фотографий",
    text: "Загрузка фото с устройства и несколько фотографий появятся позже",
    current:
      "Объявление можно подать без фотографии или добавить HTTPS-ссылку на одно фото",
  },
};
export function PlannedFeature({
  kind,
  onClose,
}: {
  kind: PlannedKind;
  onClose: () => void;
}) {
  const feature = plannedFeatures[kind];
  return (
    <div className="planned-feature">
      <span className="planned-feature-icon">
        <CalendarClock size={30} strokeWidth={1.5} />
      </span>
      <span className="planned-feature-label">Планируется</span>
      <h3>{feature.title}</h3>
      <p>{feature.text}</p>
      <div className="planned-feature-current">
        {kind === "messages" ? <Mail size={20} /> : <ShieldCheck size={20} />}
        <p>{feature.current}</p>
      </div>
      <button className="button primary full" onClick={onClose}>
        Понятно
      </button>
    </div>
  );
}

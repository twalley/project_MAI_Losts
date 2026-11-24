import { CalendarClock, ShieldCheck } from "lucide-react";
export type PlannedKind = "notifications";
export const plannedFeatures = {
  notifications: {
    title: "Уведомления",
    text: "Уведомления о новых сообщениях, совпадениях, Email/Telegram-рассылки и напоминания планируются",
    current:
      "Сейчас можно открыть чат, проверить сохранённый поиск и посмотреть свои объявления",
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
        <ShieldCheck size={20} />
        <p>{feature.current}</p>
      </div>
      <button className="button primary full" onClick={onClose}>
        Понятно
      </button>
    </div>
  );
}

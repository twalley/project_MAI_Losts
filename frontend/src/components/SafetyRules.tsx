import { Check, ShieldCheck } from "lucide-react";
import { GuideList, type GuideStep } from "./HowItWorks";

const rules: GuideStep[] = [
  {
    kind: "search",
    tone: "green",
    title: "Проверьте, кому принадлежит вещь",
    text: "Попросите назвать особую примету, которую вы не указали в объявлении: гравировку, наклейку или содержимое рюкзака. Владелец телефона может разблокировать его сам",
  },
  {
    kind: "notes",
    title: "Оставьте личные данные за кадром",
    text: "Закройте на фото номера документов и банковских карт. Не публикуйте адреса, чужие контакты и все приметы вещи — часть деталей пригодится для проверки владельца",
  },
  {
    kind: "campus",
    title: "Договоритесь о передаче в кампусе",
    text: "Выберите людное место МАИ или передайте вещь на вахту. Найденные документы лучше передать сотруднику вуза",
  },
  {
    kind: "shield",
    title: "Не переводите деньги и не сообщайте коды",
    text: "Не отправляйте предоплату за возврат вещи. Не переходите по ссылкам для оплаты доставки и не сообщайте коды из писем, СМС, пароли и данные карты",
  },
];

export function SafetyRules({ onClose }: { onClose: () => void }) {
  return (
    <div className="safety-content">
      <GuideList steps={rules} />
      <div className="notice safety-report-note">
        <ShieldCheck size={20} aria-hidden="true" />
        <p>
          Если объявление вызывает сомнения, используйте кнопку «Пожаловаться»,
          не переводите деньги и не сообщайте личные данные
        </p>
      </div>
      <button className="button primary full" onClick={onClose}>
        Всё понятно
        <Check size={17} />
      </button>
    </div>
  );
}

import { Check } from "lucide-react";
import { PaperSymbol, type PaperSymbolKind } from "./PaperSymbol";
export type GuideStep = { kind: PaperSymbolKind; title: string; text: string };
const steps: GuideStep[] = [
  {
    kind: "search",
    title: "Сначала поищите",
    text: "Посмотрите объявления и воспользуйтесь фильтрами по категории, корпусу и дате. Возможно, вашу вещь уже нашли или её владелец уже оставил заявку",
  },
  {
    kind: "notes",
    title: "Создайте объявление",
    text: "Выберите «Я потерял» или «Я нашёл». Опишите вещь, укажите место и время. Фотографию можно добавить по ссылке — это необязательно",
  },
  {
    kind: "chat",
    title: "Свяжитесь с автором",
    text: "Откройте подходящее объявление, войдите и посмотрите почту автора. Сверьте приметы вещи и договоритесь о передаче",
  },
  {
    kind: "done",
    title: "Отметьте, что вещь нашлась",
    text: "В разделе «Мои объявления» измените статус. Так другие будут знать, что история закончилась хорошо",
  },
];
export function GuideList({ steps }: { steps: GuideStep[] }) {
  return (
    <ol className="guide-list">
      {steps.map((step, index) => (
        <li className="guide-step" data-kind={step.kind} key={step.kind}>
          <div className="guide-illustration">
            <PaperSymbol kind={step.kind} />
            <span>{String(index + 1).padStart(2, "0")}</span>
          </div>
          <div className="guide-copy">
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
export function HowItWorks({ onClose }: { onClose: () => void }) {
  return (
    <div className="rules-content">
      <GuideList steps={steps} />
      <button className="button primary full" onClick={onClose}>
        Всё понятно
        <Check size={17} />
      </button>
    </div>
  );
}

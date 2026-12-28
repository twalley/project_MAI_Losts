import { Check } from "lucide-react";
import {
  PaperSymbol,
  type PaperSymbolKind,
  type PaperSymbolTone,
} from "./PaperSymbol";
export type GuideStep = {
  kind: PaperSymbolKind;
  title: string;
  text: string;
  tone?: PaperSymbolTone;
};
const steps: GuideStep[] = [
  {
    kind: "search",
    title: "Сначала поищите",
    text: "Посмотрите объявления и воспользуйтесь фильтрами по категории, корпусу и дате. Возможно, вашу вещь уже нашли или её владелец уже оставил заявку",
  },
  {
    kind: "notes",
    tone: "purple",
    title: "Создайте объявление",
    text: "Выберите «Я потерял» или «Я нашёл». Опишите вещь, укажите место и время. При желании прикрепите до 5 фотографий с устройства",
  },
  {
    kind: "chat",
    title: "Свяжитесь с автором",
    text: "Откройте подходящее объявление и напишите автору в чат или свяжитесь с автором по указанным контактам. Особые приметы уточняйте лично",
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
        <li
          className="guide-step"
          data-kind={step.kind}
          data-tone={step.tone}
          key={step.kind}
        >
          <div className="guide-illustration">
            <PaperSymbol kind={step.kind} tone={step.tone} />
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

import { PaperSymbol } from "./PaperSymbol";

export function HowSection() {
  return (
    <section className="how-section">
      <div className="container">
        <div className="how-heading">
          <span className="section-kicker">ПРОСТО БЫТЬ НЕРАВНОДУШНЫМ</span>
          <h2>Три шага навстречу своей вещи</h2>
        </div>
        <div className="how-grid">
          <div>
            <span className="step-icon">
              <PaperSymbol kind="search" />
              <small>01</small>
            </span>
            <h3>Поищите в объявлениях</h3>
            <p>
              Возможно, вашу вещь уже нашли.
              <br />
              Выберите категорию и место
            </p>
          </div>
          <div>
            <span className="step-icon">
              <PaperSymbol kind="chat" />
              <small>02</small>
            </span>
            <h3>Свяжитесь с автором</h3>
            <p>
              Уточните детали в сообщениях.
              <br />
              Договоритесь об удобной встрече
            </p>
          </div>
          <div>
            <span className="step-icon">
              <PaperSymbol kind="done" />
              <small>03</small>
            </span>
            <h3>Верните всё на свои места</h3>
            <p>
              Заберите вещь и закройте объявление.
              <br />А ещё — скажите спасибо
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

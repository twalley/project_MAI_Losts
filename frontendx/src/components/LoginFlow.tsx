import { isApiMode } from "../config";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  KeyRound,
  Mail,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { BrandMark, BrandName } from "./Brand";
import {
  CODE_LIFETIME_MS,
  DEMO_LOGIN_CODE,
  isMaiEmail,
  RESEND_DELAY_MS,
} from "../auth";
import type { User } from "../data";

export function LoginFlow({
  onComplete,
}: {
  onComplete: (user: User) => void;
}) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [issuedAt, setIssuedAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [resent, setResent] = useState(false);
  const codeInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (step !== "code") return;
    codeInput.current?.focus();
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [step]);

  const resendSeconds = Math.max(
    0,
    Math.ceil((issuedAt + RESEND_DELAY_MS - now) / 1000),
  );
  const expired = step === "code" && now >= issuedAt + CODE_LIFETIME_MS;

  function requestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isApiMode) {
      setError("Вход по коду пока недоступен. Попробуйте позже");
      return;
    }
    const address = email.trim().toLowerCase();
    if (!isMaiEmail(address)) {
      setError("Для входа нужна университетская почта @mai.education");
      return;
    }
    if (name.trim().length < 2 || name.trim().length > 20) {
      setError("Напишите ваше имя — от 2 до 20 символов");
      return;
    }
    const date = Date.now();
    setEmail(address);
    setName(name.trim());
    setIssuedAt(date);
    setNow(date);
    setCode("");
    setError("");
    setResent(false);
    setStep("code");
  }

  function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (Date.now() >= issuedAt + CODE_LIFETIME_MS) {
      setError("Время действия кода истекло — запросите новый");
      return;
    }
    if (code !== DEMO_LOGIN_CODE) {
      setError("Код не подошёл — проверьте 6 цифр и попробуйте ещё раз");
      return;
    }
    onComplete({ id: email, name: name.trim(), email });
  }

  function resendCode() {
    if (Date.now() < issuedAt + RESEND_DELAY_MS) return;
    const date = Date.now();
    setIssuedAt(date);
    setNow(date);
    setCode("");
    setError("");
    setResent(true);
    codeInput.current?.focus();
  }

  return (
    <div className="login-layout">
      <aside className="login-aside">
        <div className="login-brand">
          <BrandMark />
          <BrandName />
        </div>
        <div className="login-mail-art" aria-hidden="true">
          <div className="mail-paper">
            <span>МАИ</span>
            <i />
            <i />
            <i />
            <div>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <b key={i}>•</b>
              ))}
            </div>
          </div>
          <Mail size={112} strokeWidth={1} />
          <span className="mail-seal">
            <KeyRound size={24} strokeWidth={1.4} />
          </span>
          <span className="mail-doodle">↗</span>
        </div>
        <h3>
          Почта МАИ —<br />
          <em>ваш пропуск</em>
        </h3>
        <p>
          Без паролей и лишних формальностей — только университетская почта и
          одноразовый код
        </p>
        <span className="login-domain">
          <ShieldCheck size={14} />
          @mai.education
        </span>
      </aside>
      <div className="login-main">
        <ol className="login-progress" aria-label="Шаги входа">
          <li
            className={step === "email" ? "current" : "complete"}
            aria-current={step === "email" ? "step" : undefined}
          >
            <span>{step === "code" ? <Check size={12} /> : "01"}</span>Почта
          </li>
          <li
            className={step === "code" ? "current" : ""}
            aria-current={step === "code" ? "step" : undefined}
          >
            <span>02</span>Код из письма
          </li>
        </ol>
        {step === "email" ? (
          <form className="auth-form" onSubmit={requestCode}>
            <span className="auth-step-icon">
              <Mail size={23} strokeWidth={1.5} />
            </span>
            <h3>С чего начнём знакомство?</h3>
            <p className="auth-description">Укажите имя и почту МАИ</p>
            <label>
              Как вас зовут
              <input
                name="name"
                autoComplete="given-name"
                required
                minLength={2}
                maxLength={20}
                placeholder="Александр"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setError("");
                }}
              />
            </label>
            <label>
              Почта МАИ
              <span className="auth-email-field">
                <Mail size={17} />
                <input
                  name="email"
                  aria-label="Почта МАИ"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={100}
                  placeholder="student@mai.education"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError("");
                  }}
                />
              </span>
              <small>Только адреса с доменом @mai.education</small>
            </label>
            {error && (
              <p id="auth-error" className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="button primary full auth-continue" type="submit">
              Получить код
              <ArrowRight size={17} />
            </button>
          </form>
        ) : (
          <form className="auth-form code-form" onSubmit={verifyCode}>
            <span className="auth-step-icon code-icon">
              <KeyRound size={23} strokeWidth={1.5} />
            </span>
            <h3>Введите код из письма</h3>
            <p className="auth-description">
              Код придет на <strong className="code-address">{email}</strong>
            </p>
            <button
              type="button"
              className="change-email"
              onClick={() => {
                setStep("email");
                setError("");
                setCode("");
              }}
            >
              <ArrowLeft size={13} />
              Изменить почту
            </button>
            <label>
              Код из письма
              <input
                ref={codeInput}
                className="otp-input"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                pattern="[0-9]{6}"
                minLength={6}
                maxLength={6}
                required
                value={code}
                aria-invalid={!!error}
                aria-describedby={
                  error ? "auth-error demo-code-note" : "demo-code-note"
                }
                onChange={(event) => {
                  setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                  setError("");
                }}
              />
            </label>
            <div className={`code-lifetime ${expired ? "expired" : ""}`}>
              <Clock3 size={13} />
              <span>
                {expired ? "Срок действия кода истёк" : "Код действует 5 минут"}
              </span>
            </div>
            {error && (
              <p id="auth-error" className="form-error" role="alert">
                {error}
              </p>
            )}
            <button
              className="button primary full auth-continue"
              type="submit"
              disabled={expired}
            >
              Войти
              <ArrowRight size={17} />
            </button>
            <button
              className="resend-code"
              type="button"
              disabled={resendSeconds > 0}
              onClick={resendCode}
            >
              <RefreshCw size={13} />
              {resendSeconds > 0
                ? `Повторить через 00:${String(resendSeconds).padStart(2, "0")}`
                : "Отправить код повторно"}
            </button>
            <div className="demo-code-note" id="demo-code-note">
              <span className="demo-code-label">Для просмотра макета</span>
              <p>
                Письмо не отправляется, используйте код{" "}
                <strong>{DEMO_LOGIN_CODE}</strong>
              </p>
              {resent && (
                <small role="status">Демонстрационный код снова доступен</small>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState, type FormEvent } from "react";
import { KeyRound, Mail, RefreshCw, ShieldCheck } from "lucide-react";
import { BrandMark, BrandName } from "./Brand";
import { LegalText } from "./LegalPanel";
import { api, type CodeChallenge, type Terms } from "../api/client";
import { isMaiEmail } from "../auth";
import type { User } from "../data";

export function LoginFlow({
  onComplete,
}: {
  onComplete: (user: User) => void | Promise<void>;
}) {
  const [mode, setMode] = useState<"login" | "register" | "reset">("login");
  const [step, setStep] = useState<"email" | "code" | "password">("email");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState<CodeChallenge | null>(null);
  const [ticket, setTicket] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [terms, setTerms] = useState<Terms | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let current = true;
    api
      .terms()
      .then((value) => {
        if (current) setTerms(value);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);
  useEffect(() => {
    if (step === "code") input.current?.focus();
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [step]);
  const seconds = Math.max(0, Math.ceil((resendAt - now) / 1000));
  function switchMode(next: typeof mode) {
    setMode(next);
    setStep("email");
    setCode("");
    setPassword("");
    setConfirmation("");
    setError("");
    setAccepted(false);
    setChallenge(null);
  }
  async function action(work: () => Promise<void>) {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      await work();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Не удалось выполнить действие",
      );
    } finally {
      setLoading(false);
    }
  }
  async function requestCode() {
    const address = email.trim().toLowerCase();
    if (!isMaiEmail(address))
      throw new Error("Нужна университетская почта @mai.education");
    const next = await api.requestCode(
      address,
      name.trim(),
      mode === "reset" ? "ResetPassword" : "Register",
    );
    setEmail(address);
    setChallenge(next);
    setResendAt(Date.now() + next.resendAfterSeconds * 1000);
    setNow(Date.now());
    setCode("");
    setStep("code");
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void action(async () => {
      if (!isMaiEmail(email.trim()))
        throw new Error("Нужна университетская почта @mai.education");
      if (mode === "login") {
        await onComplete(await api.login(email.trim().toLowerCase(), password));
        return;
      }
      if (step === "email") {
        await requestCode();
        return;
      }
      if (step === "code") {
        const result = await api.verifyCode(
          email,
          challenge!.challengeId,
          code,
        );
        setTicket(result.ticket);
        setStep("password");
        return;
      }
      if (password !== confirmation) throw new Error("Пароли не совпадают");
      if (!terms || !accepted)
        throw new Error("Прочитайте соглашение и подтвердите его принятие");
      await onComplete(
        await api.completeRegistration(
          email,
          ticket,
          password,
          terms.version,
          mode === "reset",
        ),
      );
    });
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
        </div>
        <h3>
          Почта МАИ —<br />
          <em>ваш пропуск</em>
        </h3>
        <p>
          Подтвердите университетскую почту и создайте пароль. В дальнейшем
          используйте его для входа
        </p>
        <span className="login-domain">
          <ShieldCheck size={14} />
          @mai.education
        </span>
      </aside>
      <div className="login-main">
        {mode === "login" ? (
          <div className="auth-mode-switch">
            <button className="active" type="button">
              Вход
            </button>
            <button type="button" onClick={() => switchMode("register")}>
              Регистрация
            </button>
          </div>
        ) : (
          <ol className="login-progress" aria-label="Шаги регистрации">
            {["email", "code", "password"].map((item, index) => (
              <li
                key={item}
                className={step === item ? "current" : ""}
                aria-current={step === item ? "step" : undefined}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                {["Почта", "Код", "Пароль"][index]}
              </li>
            ))}
          </ol>
        )}
        <form className="auth-form" onSubmit={submit}>
          <span className="auth-step-icon">
            <KeyRound size={23} strokeWidth={1.5} />
          </span>
          <h3>
            {mode === "login"
              ? "С возвращением в МАИ"
              : step === "email"
                ? mode === "reset"
                  ? "Восстановим доступ"
                  : "Давайте познакомимся"
                : step === "code"
                  ? "Введите код из письма"
                  : mode === "reset"
                    ? "Придумайте новый пароль"
                    : "Осталось создать пароль"}
          </h3>
          <p className="auth-description">
            {mode === "login" ? (
              "Войдите по почте МАИ и паролю"
            ) : step === "email" ? (
              "На университетскую почту придёт код подтверждения"
            ) : step === "code" ? (
              <>
                Код придёт на <strong>{email}</strong>
              </>
            ) : (
              <>
                Почта подтверждена: <strong>{email}</strong>
              </>
            )}
          </p>
          {step === "email" && (
            <>
              {mode === "register" && (
                <label>
                  Как вас зовут
                  <input
                    name="name"
                    autoComplete="given-name"
                    minLength={2}
                    maxLength={20}
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Александр"
                  />
                </label>
              )}
              <label>
                Почта МАИ
                <span className="auth-email-field">
                  <Mail size={17} />
                  <input
                    type="email"
                    name="email"
                    aria-label="Почта МАИ"
                    autoComplete="email"
                    required
                    maxLength={100}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="student@mai.education"
                  />
                </span>
                <small>Только адреса @mai.education</small>
              </label>
            </>
          )}
          {step === "code" && (
            <>
              <button
                className="text-button"
                type="button"
                disabled={loading}
                onClick={() => {
                  setStep("email");
                  setError("");
                }}
              >
                Изменить почту
              </button>
              <label>
                Код из письма
                <input
                  className="otp-input"
                  aria-label="Код из письма"
                  ref={input}
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  minLength={6}
                  maxLength={6}
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  required
                  placeholder="000000"
                />
              </label>
              <small className="muted">Код действует 5 минут</small>
              {challenge?.developmentCode && (
                <div className="local-mail-note">
                  <strong>Локальная проверка</strong>
                  <p>
                    Письмо не отправлено. Код для этого запроса:{" "}
                    <b>{challenge.developmentCode}</b>
                  </p>
                </div>
              )}
            </>
          )}
          {(mode === "login" || step === "password") && (
            <>
              <label>
                {mode === "login" ? "Пароль" : "Новый пароль"}
                <input
                  type="password"
                  name="password"
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  minLength={8}
                  maxLength={72}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Минимум 8 символов"
                />
              </label>
              {mode !== "login" && (
                <>
                  <label>
                    Повторите пароль
                    <input
                      type="password"
                      name="confirmation"
                      autoComplete="new-password"
                      required
                      value={confirmation}
                      onChange={(event) => setConfirmation(event.target.value)}
                    />
                  </label>
                  <details className="auth-terms">
                    <summary>Прочитать пользовательское соглашение</summary>
                    {terms ? (
                      <LegalText terms={terms} />
                    ) : (
                      <p>
                        Не удалось загрузить соглашение с сервера. Обновите
                        страницу
                      </p>
                    )}
                  </details>
                  <label className="agreement-check">
                    <input
                      type="checkbox"
                      checked={accepted}
                      onChange={(event) => setAccepted(event.target.checked)}
                      required
                    />
                    Принимаю пользовательское соглашение
                    {terms?.isDraft ? " тестовой редакции" : ""}
                  </label>
                </>
              )}
            </>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="button primary full auth-continue"
            type="submit"
            disabled={loading || (step === "password" && (!terms || !accepted))}
          >
            {loading
              ? "Подождите…"
              : mode === "login"
                ? "Войти"
                : step === "email"
                  ? "Получить код"
                  : step === "code"
                    ? "Подтвердить код"
                    : mode === "reset"
                      ? "Сохранить пароль и войти"
                      : "Создать аккаунт"}
          </button>
          {step === "code" && (
            <button
              className="resend-code"
              type="button"
              disabled={seconds > 0 || loading}
              onClick={() => void action(requestCode)}
            >
              <RefreshCw size={13} />
              {seconds > 0
                ? `Повторить через ${seconds} с`
                : "Отправить код повторно"}
            </button>
          )}
          {mode === "login" && (
            <>
              <button
                className="text-button"
                type="button"
                onClick={() => switchMode("reset")}
              >
                Забыли пароль?
              </button>
              <button
                className="button secondary full"
                type="button"
                onClick={() => switchMode("register")}
              >
                Создать аккаунт
              </button>
            </>
          )}
          {mode !== "login" && (
            <button
              className="text-button"
              type="button"
              onClick={() => switchMode("login")}
            >
              Уже есть аккаунт? Войти
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

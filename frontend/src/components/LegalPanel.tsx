import { useEffect, useState } from "react";
import { api, type Terms } from "../api/client";
import { legalPreview } from "../legal-preview";

export function LegalText({ terms }: { terms: Terms }) {
  return (
    <article className="legal-document">
      {terms.isDraft && (
        <p className="legal-draft">
          Тестовая редакция: реквизиты администратора и контакт для обращений
          ещё уточняются
        </p>
      )}
      <p className="legal-version">Редакция {terms.version}</p>
      <div>
        {terms.text
          .split(/\n\n+/)
          .map((paragraph, index) =>
            /^\d+\. [А-ЯЁ]/.test(paragraph) ? (
              <h3 key={index}>{paragraph}</h3>
            ) : (
              <p key={index}>{paragraph}</p>
            ),
          )}
      </div>
    </article>
  );
}

export function LegalPanel({
  required = false,
  onAccepted,
}: {
  required?: boolean;
  onAccepted: () => void | Promise<void>;
}) {
  const [terms, setTerms] = useState<Terms>(legalPreview);
  const [loaded, setLoaded] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let current = true;
    api
      .terms()
      .then((value) => {
        if (current) {
          setTerms(value);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (current && required)
          setError(
            "Не удалось получить текущую редакцию с сервера. Попробуйте обновить страницу",
          );
      });
    return () => {
      current = false;
    };
  }, [required]);
  return (
    <div>
      <LegalText terms={terms} />
      {required && (
        <form
          className="legal-accept-form"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!accepted || !loaded) return;
            setLoading(true);
            setError("");
            try {
              await api.acceptTerms(terms.version);
              await onAccepted();
            } catch (error) {
              setError(
                error instanceof Error
                  ? error.message
                  : "Не удалось сохранить принятие соглашения",
              );
            } finally {
              setLoading(false);
            }
          }}
        >
          <label className="agreement-check">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
              required
            />
            Принимаю пользовательское соглашение этой редакции
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="button primary"
            type="submit"
            disabled={!accepted || !loaded || loading}
          >
            {loading ? "Сохраняем…" : "Принять и продолжить"}
          </button>
        </form>
      )}
    </div>
  );
}

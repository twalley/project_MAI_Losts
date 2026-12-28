import { useState } from "react";
import { Flag } from "lucide-react";
import { api } from "../api/client";

export function ReportForm({
  postId,
  onSent,
}: {
  postId: string;
  onSent: () => void;
}) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  return (
    <form
      className="report-form feature-form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (loading) return;
        setLoading(true);
        setError("");
        try {
          await api.report(postId, reason, details);
          onSent();
        } catch (error) {
          setError(
            error instanceof Error ? error.message : "Жалоба не отправлена",
          );
        } finally {
          setLoading(false);
        }
      }}
    >
      <p className="muted">
        Сообщите, что не так с объявлением. Жалобу увидит модератор
      </p>
      <label>
        Причина
        <select
          aria-label="Причина жалобы"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          required
        >
          <option value="" disabled>
            Выберите причину
          </option>
          {[
            "Спам или реклама",
            "Мошенничество",
            "Открытые персональные данные",
            "Оскорбления",
            "Другое",
          ].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>
      <label>
        Подробности <span className="optional">необязательно</span>
        <textarea
          aria-label="Подробности жалобы"
          rows={4}
          maxLength={1000}
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          placeholder="Расскажите о проблеме"
        />
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button primary full" type="submit" disabled={loading}>
        <Flag size={17} />
        {loading ? "Отправляем…" : "Отправить жалобу"}
      </button>
    </form>
  );
}

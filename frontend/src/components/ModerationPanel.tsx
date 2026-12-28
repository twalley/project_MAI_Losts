import { useEffect, useState } from "react";
import {
  Download,
  Eye,
  EyeOff,
  Flag,
  ListChecks,
  ScrollText,
  Trash2,
} from "lucide-react";
import { api, type AuditLog, type Report } from "../api/client";
import { statusLabels, type Post } from "../data";

export function ModerationPanel({
  onChanged,
  onOpenPost,
}: {
  onChanged: () => void | Promise<void>;
  onOpenPost: (id: string) => void;
}) {
  const [tab, setTab] = useState<"posts" | "reports" | "logs">("posts");
  const [posts, setPosts] = useState<Post[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [summary, setSummary] = useState({
    posts: 0,
    pendingReports: 0,
    logs: 0,
  });
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});
  useEffect(() => {
    let alive = true;
    setBusy(true);
    setError("");
    async function load() {
      try {
        const counts = await api.moderationSummary();
        if (!alive) return;
        setSummary(counts);
        if (tab === "posts") {
          const result = await api.moderationPosts(page);
          if (alive) {
            setPosts((previous) =>
              page === 0 ? result.items : [...previous, ...result.items],
            );
            setMore(result.hasMore);
          }
        }
        if (tab === "reports") {
          const result = await api.moderationReports(page);
          if (alive) {
            setReports((previous) =>
              page === 0 ? result.items : [...previous, ...result.items],
            );
            setMore(result.hasMore);
          }
        }
        if (tab === "logs") {
          const result = await api.moderationLogs(page);
          if (alive) {
            setLogs((previous) =>
              page === 0 ? result.items : [...previous, ...result.items],
            );
            setMore(result.hasMore);
          }
        }
      } catch (error) {
        if (alive)
          setError(
            error instanceof Error
              ? error.message
              : "Не удалось загрузить панель",
          );
      } finally {
        if (alive) setBusy(false);
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [tab, page, refresh]);
  async function change(work: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await work();
      setConfirm(null);
      setPage(0);
      setRefresh((value) => value + 1);
      await onChanged();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Не удалось выполнить действие",
      );
      setBusy(false);
    }
  }
  return (
    <div className="admin-panel">
      <div className="admin-summary">
        <div>
          <strong>{summary.posts}</strong>
          <span>объявлений</span>
        </div>
        <div>
          <strong>{summary.pendingReports}</strong>
          <span>жалоб на проверке</span>
        </div>
        <div>
          <strong>{summary.logs}</strong>
          <span>записей в журнале</span>
        </div>
      </div>
      <div className="admin-toolbar">
        <div className="feature-tabs" aria-label="Разделы модерации">
          {(
            [
              { id: "posts", title: "Объявления", Icon: ListChecks },
              { id: "reports", title: "Жалобы", Icon: Flag },
              { id: "logs", title: "Журнал", Icon: ScrollText },
            ] as const
          ).map(({ id, title, Icon }) => (
            <button
              key={id}
              className={tab === id ? "active" : ""}
              onClick={() => {
                setTab(id);
                setPage(0);
              }}
            >
              <Icon size={16} />
              {title}
            </button>
          ))}
        </div>
        <button
          className="button secondary"
          disabled={busy}
          onClick={() =>
            void change(async () => {
              const blob = await api.exportExcel();
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = "mai-posts.xlsx";
              link.click();
              window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            })
          }
        >
          <Download size={16} />
          Excel
        </button>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {busy && (
        <p role="status" className="muted">
          Загружаем…
        </p>
      )}
      {tab === "posts" && (
        <div className="admin-post-list">
          {posts.map((post) => (
            <article className="admin-post" key={post.id}>
              <div>
                <button
                  className="admin-post-title"
                  onClick={() => onOpenPost(post.id)}
                >
                  {post.title}
                </button>
                <p>
                  {post.author} · {post.category} · {statusLabels[post.status]}
                </p>
                {post.isHidden && (
                  <span className="admin-hidden">
                    Скрыто · {post.hiddenReason || "Модерация"}
                  </span>
                )}
              </div>
              <div className="admin-post-actions">
                <button
                  className="button secondary"
                  disabled={busy}
                  onClick={() =>
                    void change(() =>
                      api.visibility(
                        post.id,
                        !post.isHidden,
                        "Объявление скрыто после проверки модератором",
                      ),
                    )
                  }
                >
                  {post.isHidden ? <Eye size={15} /> : <EyeOff size={15} />}
                  {post.isHidden ? "Вернуть в ленту" : "Скрыть"}
                </button>
                <button
                  className="text-button"
                  disabled={busy || post.status === "closed"}
                  onClick={() =>
                    void change(() => api.changeStatus(post.id, "closed"))
                  }
                >
                  Закрыть объявление
                </button>
                <button
                  className="text-button danger"
                  disabled={busy}
                  onClick={() => setConfirm(post.id)}
                >
                  <Trash2 size={14} />
                  Удалить
                </button>
              </div>
              {confirm === post.id && (
                <div className="admin-delete-confirm">
                  <p>
                    Удалить объявление «{post.title}»? Оно исчезнет из ленты,
                    история действий сохранится
                  </p>
                  <button
                    className="button primary"
                    disabled={busy}
                    onClick={() => void change(() => api.deletePost(post.id))}
                  >
                    Подтвердить удаление
                  </button>
                  <button
                    className="text-button"
                    onClick={() => setConfirm(null)}
                  >
                    Отмена
                  </button>
                </div>
              )}
            </article>
          ))}
          {!posts.length && !busy && (
            <p className="muted">Объявлений пока нет</p>
          )}
        </div>
      )}
      {tab === "reports" && (
        <div className="admin-report-list">
          {reports.map((report) => (
            <article className="admin-report" key={report.id}>
              <div className="admin-report-heading">
                <strong>{report.reason}</strong>
                <span>
                  {
                    {
                      Pending: "На проверке",
                      Resolved: "Рассмотрена",
                      Rejected: "Отклонена",
                    }[report.status]
                  }
                </span>
              </div>
              <button
                className="text-button"
                onClick={() => onOpenPost(String(report.postId))}
              >
                {report.postTitle}
              </button>
              <p>{report.details || "Без дополнительных подробностей"}</p>
              <small>
                {report.author} ·{" "}
                {new Date(report.createdAt).toLocaleString("ru-RU")}
              </small>
              {report.status === "Pending" ? (
                <>
                  <label>
                    Комментарий модератора
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={notes[report.id] || ""}
                      onChange={(event) =>
                        setNotes((previous) => ({
                          ...previous,
                          [report.id]: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <div className="admin-report-actions">
                    <button
                      className="button primary"
                      disabled={busy}
                      onClick={() =>
                        void change(() =>
                          api.resolveReport(
                            report.id,
                            "Resolved",
                            notes[report.id] || "",
                          ),
                        )
                      }
                    >
                      Жалоба рассмотрена
                    </button>
                    <button
                      className="button secondary"
                      disabled={busy}
                      onClick={() =>
                        void change(() =>
                          api.resolveReport(
                            report.id,
                            "Rejected",
                            notes[report.id] || "",
                          ),
                        )
                      }
                    >
                      Отклонить
                    </button>
                  </div>
                </>
              ) : (
                report.moderatorNote && (
                  <p className="admin-moderator-note">{report.moderatorNote}</p>
                )
              )}
            </article>
          ))}
          {!reports.length && !busy && <p className="muted">Жалоб пока нет</p>}
        </div>
      )}
      {tab === "logs" && (
        <ol className="audit-list">
          {logs.map((log) => (
            <li key={log.id}>
              <strong>{log.action}</strong>
              <p>{log.target}</p>
              <small>
                {log.actor} · {new Date(log.createdAt).toLocaleString("ru-RU")}
              </small>
            </li>
          ))}
        </ol>
      )}
      {more && (
        <button
          className="button secondary"
          disabled={busy}
          onClick={() => setPage((value) => value + 1)}
        >
          Загрузить ещё
        </button>
      )}
    </div>
  );
}

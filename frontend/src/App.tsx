import { PostCard } from "./components/PostCard";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { FeedToolbar } from "./components/FeedToolbar";
import { FeedFilters } from "./components/FeedFilters";
import { HowSection } from "./components/HowSection";
import { Footer } from "./components/Footer";
import { PostDetail } from "./components/PostDetail";
import { ProfilePanel } from "./components/ProfilePanel";
import { ChatPanel } from "./components/ChatPanel";
import { LegalPanel } from "./components/LegalPanel";
import { ModerationPanel } from "./components/ModerationPanel";
import { ReportForm } from "./components/ReportForm";
import { SavedSearches } from "./components/SavedSearches";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  Check,
  ChevronLeft,
  GraduationCap,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { EmptyState } from "./components/EmptyState";
import { Modal } from "./components/Modal";
import { PostForm } from "./components/PostForm";
import { LoginFlow } from "./components/LoginFlow";
import { HowItWorks } from "./components/HowItWorks";
import { SafetyRules } from "./components/SafetyRules";
import { PlannedFeature } from "./components/PlannedFeature";
import { usePostFeed } from "./hooks/usePostFeed";
import { api } from "./api/client";
import {
  emptyFilters,
  withoutTrailingPeriods,
  type Filters,
  type Post,
  type Status,
  type User,
} from "./data";
import type { Page, ModalState } from "./types";

const plural = (n: number) =>
  n % 10 === 1 && n % 100 !== 11
    ? "объявление"
    : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)
      ? "объявления"
      : "объявлений";
function modalTitle(modal: NonNullable<ModalState>): string {
  switch (modal.kind) {
    case "login":
      return "С возвращением в МАИ";
    case "rules":
      return "Как это работает";
    case "safety":
      return "Безопасность";
    case "profile":
      return "Личный кабинет";
    case "detail":
      return "Объявление";
    case "create":
      return modal.edit
        ? "Редактировать объявление"
        : "Давайте поможем вещи найтись";
    case "planned":
      return "Уведомления";
    case "messages":
      return "Сообщения";
    case "moderation":
      return "Панель модератора";
    case "searches":
      return "Сохранённые поиски";
    case "terms":
      return "Пользовательское соглашение";
    case "report":
      return "Пожаловаться на объявление";
    case "delete":
      return "Удалить объявление?";
  }
}

export default function App() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const userRef = useRef(user);
  userRef.current = user;
  const [needsTerms, setNeedsTerms] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const savedRef = useRef(saved);
  savedRef.current = saved;
  const favoriteBusy = useRef(new Set<string>());
  const [apiLoading, setApiLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState<Page>("feed");
  const [modal, setModal] = useState<ModalState>(null);
  const [toast, setToast] = useState("");
  const [sort, setSort] = useState("new");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [filterOpen, setFilterOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [contactShown, setContactShown] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);
  const [detailPost, setDetailPost] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState(false);
  const pendingAction = useRef<(() => void) | null>(null);
  const feedRef = useRef<HTMLElement>(null);
  const loadSequence = useRef(0);
  const detailSequence = useRef(0);
  const activePost =
    modal?.kind === "detail" && detailPost?.id === modal.id
      ? detailPost
      : undefined;
  async function loadData() {
    const generation = ++loadSequence.current;
    setApiLoading(true);
    setApiError("");
    try {
      const [feed, session] = await Promise.all([
        api.getPosts({ pageSize: 6 }),
        api.session(),
      ]);
      const [mine, favorites] =
        session.user && !session.needsTermsAcceptance
          ? await Promise.all([api.mine(), api.favorites()])
          : [[], []];
      if (generation !== loadSequence.current) return null;
      const values = new Map(feed.items.map((post) => [post.id, post]));
      mine.forEach((post) => values.set(post.id, post));
      setPosts([...values.values()]);
      setUser(session.user);
      setNeedsTerms(session.needsTermsAcceptance);
      if (session.user && session.needsTermsAcceptance)
        setModal({ kind: "terms", required: true });
      setSaved(favorites);
      return session;
    } catch (error) {
      if (generation === loadSequence.current)
        setApiError(
          error instanceof Error
            ? error.message
            : "Не удалось загрузить объявления",
        );
      return null;
    } finally {
      if (generation === loadSequence.current) setApiLoading(false);
    }
  }
  useEffect(() => {
    void loadData();
    return () => {
      loadSequence.current++;
    };
  }, [refresh]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    function expired() {
      setUser(null);
      setSaved([]);
      setNeedsTerms(false);
      setModal({ kind: "login" });
    }
    window.addEventListener("mai-auth-required", expired);
    return () => window.removeEventListener("mai-auth-required", expired);
  }, []);
  function notify(message: string) {
    setToast(message);
  }
  function requireAuth(action: () => void) {
    if (!user) {
      pendingAction.current = action;
      setModal({ kind: "login" });
    } else if (needsTerms) {
      pendingAction.current = action;
      setModal({ kind: "terms", required: true });
    } else action();
  }
  function closeModal() {
    setModal(null);
    pendingAction.current = null;
    detailSequence.current++;
  }
  function openDetail(id: string) {
    const generation = ++detailSequence.current;
    setActivePhoto(0);
    setContactShown(false);
    setDetailPost(posts.find((post) => post.id === id) || null);
    setModal({ kind: "detail", id });
    void api
      .getPost(id)
      .then((value) => {
        if (generation === detailSequence.current) setDetailPost(value);
      })
      .catch((error) => {
        if (generation === detailSequence.current) {
          setDetailPost(null);
          notify(error.message);
        }
      });
  }
  function navigate(next: Page) {
    setPage(next);
    setNavOpen(false);
    setFilters(emptyFilters);
    setQuery("");
    if (next !== "feed")
      window.setTimeout(
        () =>
          feedRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          }),
        30,
      );
  }
  function go(next: Page) {
    if (next === "feed") navigate(next);
    else requireAuth(() => navigate(next));
  }
  function setFilter(key: keyof Filters, value: string | boolean) {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }
  async function changeStatus(post: Post, status: Status) {
    try {
      const value = await api.changeStatus(post.id, status);
      setPosts((previous) =>
        previous.map((item) => (item.id === value.id ? value : item)),
      );
      setRefresh((value) => value + 1);
      notify("Статус объявления обновлён");
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Не удалось изменить статус",
      );
    }
  }
  function toggleSaved(id: string) {
    requireAuth(() => {
      void (async () => {
        if (favoriteBusy.current.has(id)) return;
        favoriteBusy.current.add(id);
        try {
          const value = !savedRef.current.includes(id);
          await api.favorite(id, value);
          setSaved((previous) =>
            value
              ? [...new Set([...previous, id])]
              : previous.filter((item) => item !== id),
          );
          if (page === "saved") setRefresh((value) => value + 1);
        } catch (error) {
          notify(
            error instanceof Error
              ? error.message
              : "Не удалось обновить избранное",
          );
        } finally {
          favoriteBusy.current.delete(id);
        }
      })();
    });
  }
  async function savePost(post: Post, files: File[]) {
    const existing = posts.some((item) => item.id === post.id);
    const value = await api.savePost(post, files, existing);
    setPosts((previous) => [
      ...previous.filter((item) => item.id !== value.id),
      value,
    ]);
    setModal(null);
    setPage("mine");
    setFilters({ ...emptyFilters, activeOnly: false });
    setRefresh((value) => value + 1);
    const message = existing
      ? "Изменения сохранены"
      : "Объявление опубликовано";
    notify(message);
    void api
      .matches(value.id)
      .then((matches) => {
        if (matches.length)
          notify(`${message}. Похожих объявлений: ${matches.length}`);
      })
      .catch(() => {});
  }

  async function completeLogin(_account?: User) {
    const session = await loadData();
    if (!session?.user)
      throw new Error(
        "Не удалось загрузить аккаунт. Попробуйте обновить страницу",
      );
    if (session.needsTermsAcceptance) {
      setModal({ kind: "terms", required: true });
      return;
    }
    setModal(null);
    notify("Вы вошли в аккаунт");
    const action = pendingAction.current;
    pendingAction.current = null;
    if (action) window.setTimeout(action, 0);
  }
  async function logout() {
    try {
      await api.logout();
      loadSequence.current++;
      setUser(null);
      setSaved([]);
      setNeedsTerms(false);
      closeModal();
      navigate("feed");
      await loadData();
      notify("Вы вышли из аккаунта");
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Не удалось выйти из аккаунта",
      );
    }
  }
  function openChat(post: Post) {
    requireAuth(() => {
      void (async () => {
        try {
          const conversationId =
            userRef.current?.id === post.authorId
              ? undefined
              : await api.startChat(post.id);
          setModal({ kind: "messages", conversationId });
        } catch (error) {
          notify(
            error instanceof Error ? error.message : "Не удалось открыть чат",
          );
        }
      })();
    });
  }
  const catalog = usePostFeed(
    filters,
    sort,
    page === "feed" ? "public" : page,
    user?.id,
    page === "feed" || Boolean(user && !needsTerms),
    refresh,
  );
  const results = catalog.items;
  useEffect(() => {
    if (!catalog.items.length) return;
    setPosts((previous) => {
      const values = new Map(previous.map((post) => [post.id, post]));
      catalog.items.forEach((post) => values.set(post.id, post));
      return [...values.values()];
    });
  }, [catalog.items]);
  const filterCount = [
    filters.category,
    filters.building,
    filters.floor,
    filters.period,
  ].filter(Boolean).length;
  const myPosts = posts.filter(
    (post) => post.authorId === user?.id && !post.isDeleted,
  );

  return (
    <>
      <div className="university-bar">
        <div className="container">
          <span>
            <GraduationCap size={14} />
            Студенческий сервис Московского авиационного института
          </span>
          <button onClick={() => setModal({ kind: "safety" })}>
            <ShieldCheck size={13} />
            Помогаем друг другу безопасно
          </button>
        </div>
      </div>
      <Header
        go={go}
        navOpen={navOpen}
        page={page}
        requireAuth={requireAuth}
        setNavOpen={setNavOpen}
        setModal={setModal}
        saved={saved}
        user={user}
      />

      <main>
        {page === "feed" && (
          <Hero
            setFilter={setFilter}
            query={query}
            feedRef={feedRef}
            setQuery={setQuery}
            filters={filters}
            requireAuth={requireAuth}
            setModal={setModal}
            posts={posts.filter((post) => !post.isHidden && !post.isDeleted)}
            openDetail={openDetail}
          />
        )}

        <section
          className={`feed-section container ${page !== "feed" ? "inner-page" : ""}`}
          data-page={page}
          ref={feedRef}
        >
          {(apiLoading || catalog.loading) && (
            <p className="api-feedback" role="status">
              Загружаем объявления…
            </p>
          )}
          {(apiError || catalog.error) && (
            <div className="api-feedback error" role="alert">
              <p>{apiError || catalog.error}</p>
              <button
                className="button secondary"
                onClick={() => setRefresh((value) => value + 1)}
              >
                Повторить
              </button>
            </div>
          )}
          {page === "saved" && (
            <p className="local-saved-note">
              Избранное сохраняется в вашем аккаунте
            </p>
          )}
          <div className="section-title">
            <div>
              {page !== "feed" && (
                <span className="section-kicker">ЛИЧНОЕ ПРОСТРАНСТВО</span>
              )}
              <h2>
                {page === "saved"
                  ? "Избранное"
                  : page === "mine"
                    ? "Мои объявления"
                    : "Объявления"}
                <span>{catalog.total}</span>
              </h2>
              {page === "mine" && (
                <p className="section-description">
                  Здесь ваши находки и поиски — обновляйте детали и отмечайте,
                  когда вещь найдётся
                </p>
              )}
              {page === "saved" && (
                <p className="section-description">
                  Объявления, которые вы сохранили, чтобы вернуться к ним позже
                </p>
              )}
            </div>
            {page === "feed" ? (
              <button
                className="text-button"
                onClick={() =>
                  requireAuth(() => setModal({ kind: "searches" }))
                }
              >
                <Bell size={16} />
                Сохранить поиск
              </button>
            ) : (
              <div className="section-heading-actions">
                {page === "mine" && myPosts.length > 0 && (
                  <button
                    className="button primary"
                    onClick={() =>
                      requireAuth(() => setModal({ kind: "create" }))
                    }
                  >
                    <Plus size={16} />
                    Подать объявление
                  </button>
                )}
                <button className="text-button" onClick={() => go("feed")}>
                  <ChevronLeft size={16} />
                  Ко всем объявлениям
                </button>
              </div>
            )}
          </div>
          {
            <>
              <FeedToolbar
                filters={filters}
                setFilter={setFilter}
                activeCount={catalog.stats.activeTotal}
                sort={sort}
                setSort={setSort}
                view={view}
                setView={setView}
              />
              <div className="feed-layout">
                <FeedFilters
                  filterOpen={filterOpen}
                  setFilterOpen={setFilterOpen}
                  filterCount={filterCount}
                  filters={filters}
                  setFilter={setFilter}
                  activeCount={catalog.stats.activeTotal}
                  categoryCounts={catalog.stats.categories}
                  sort={sort}
                  setSort={setSort}
                  setFilters={setFilters}
                  setQuery={setQuery}
                  setModal={setModal}
                />
                <div className="results-area">
                  {page !== "feed" && (
                    <form
                      className="inner-search"
                      onSubmit={(e) => e.preventDefault()}
                    >
                      <Search size={18} />
                      <input
                        aria-label="Поиск в объявлениях"
                        placeholder="Найти объявление…"
                        value={filters.query}
                        onChange={(e) => setFilter("query", e.target.value)}
                      />
                    </form>
                  )}
                  {(filters.query || filterCount > 0) && (
                    <div className="active-filters">
                      <span>Найдено: {catalog.total}</span>
                      {filters.query && (
                        <button
                          onClick={() => {
                            setFilter("query", "");
                            setQuery("");
                          }}
                        >
                          «{filters.query}»<X size={12} />
                        </button>
                      )}
                      {(
                        ["category", "building", "floor", "period"] as const
                      ).map(
                        (key) =>
                          filters[key] && (
                            <button
                              key={key}
                              onClick={() => setFilter(key, "")}
                            >
                              {key === "floor"
                                ? `${filters[key]} этаж`
                                : key === "period"
                                  ? `${filters[key]} дн.`
                                  : filters[key]}
                              <X size={12} />
                            </button>
                          ),
                      )}
                    </div>
                  )}
                  {results.length ? (
                    <>
                      <div
                        className={`post-grid ${view === "list" ? "list-view" : ""}`}
                      >
                        {results.map((post) => (
                          <PostCard
                            key={post.id}
                            post={post}
                            openDetail={openDetail}
                            saved={saved}
                            toggleSaved={toggleSaved}
                            page={page}
                            setModal={setModal}
                            changeStatus={changeStatus}
                          />
                        ))}
                      </div>
                      {catalog.hasMore && (
                        <button
                          className="load-more button white"
                          onClick={() => void catalog.loadMore()}
                          disabled={catalog.loading}
                        >
                          {catalog.loading
                            ? "Загружаем…"
                            : `Показать ещё ${Math.min(6, catalog.total - results.length)}`}
                        </button>
                      )}
                      <p className="results-caption">
                        Показано {results.length} из {catalog.total}{" "}
                        {plural(catalog.total)}
                      </p>
                    </>
                  ) : !apiLoading &&
                    !catalog.loading &&
                    !apiError &&
                    !catalog.error ? (
                    <EmptyState
                      title={
                        page === "saved" && saved.length === 0
                          ? "Сохраните то, что важно"
                          : page === "mine" && !myPosts.length
                            ? "Здесь будут ваши объявления"
                            : "Пока ничего не нашлось"
                      }
                      text={
                        page === "saved" && saved.length === 0
                          ? "Нажмите на закладку в карточке — объявление останется под рукой"
                          : page === "mine" && !myPosts.length
                            ? "Расскажите о потерянной вещи или помогите кому-то вернуть свою"
                            : "Попробуйте другой запрос или уберите часть фильтров. Можно оставить объявление — так вас тоже смогут найти"
                      }
                      action={
                        page === "mine"
                          ? "Подать объявление"
                          : "Ко всем объявлениям"
                      }
                      onAction={() =>
                        page === "mine"
                          ? requireAuth(() => setModal({ kind: "create" }))
                          : go("feed")
                      }
                    />
                  ) : null}
                  <div className="search-subscribe">
                    <span className="subscribe-icon">
                      <Bell size={23} />
                    </span>
                    <div>
                      <h3>Не нашлось сейчас — найдётся позже</h3>
                      <p>
                        Сохраните поиск, чтобы следить за похожими объявлениями
                      </p>
                    </div>
                    <button
                      className="button white"
                      onClick={() =>
                        requireAuth(() => setModal({ kind: "searches" }))
                      }
                    >
                      Сохранить поиск
                    </button>
                  </div>
                </div>
              </div>
            </>
          }
        </section>
        {page === "feed" && <HowSection />}
      </main>
      <Footer go={go} setModal={setModal} user={user} />
      {modal && (
        <Modal
          key={modal.kind === "planned" ? modal.feature : modal.kind}
          title={modalTitle(modal)}
          onClose={closeModal}
          variant={modal.kind}
          wide={[
            "login",
            "create",
            "detail",
            "messages",
            "moderation",
            "terms",
          ].includes(modal.kind)}
        >
          {modal.kind === "planned" && (
            <PlannedFeature kind={modal.feature} onClose={closeModal} />
          )}
          {modal.kind === "login" && <LoginFlow onComplete={completeLogin} />}
          {modal.kind === "create" && user && (
            <PostForm
              user={user}
              existing={posts.find(
                (post) => post.id === modal.edit && post.authorId === user.id,
              )}
              onSave={savePost}
            />
          )}
          {modal.kind === "detail" && activePost && (
            <PostDetail
              key={activePost.id}
              activePost={activePost}
              activePhoto={activePhoto}
              saved={saved}
              toggleSaved={toggleSaved}
              setActivePhoto={setActivePhoto}
              setModal={setModal}
              requireAuth={requireAuth}
              openDetail={openDetail}
              setContactShown={setContactShown}
              contactShown={contactShown}
              revealContacts={Boolean(modal.revealContacts)}
              user={user}
              onChat={() => openChat(activePost)}
            />
          )}
          {modal.kind === "detail" && !activePost && (
            <EmptyState
              title="Объявление больше не доступно"
              text="Возможно, его удалил автор или модератор"
            />
          )}
          {modal.kind === "messages" && user && (
            <ChatPanel
              user={user}
              initialId={modal.conversationId}
              onOpenPost={openDetail}
            />
          )}
          {modal.kind === "moderation" && user?.role === "admin" && (
            <ModerationPanel
              onChanged={() => setRefresh((value) => value + 1)}
              onOpenPost={openDetail}
            />
          )}
          {modal.kind === "terms" && (
            <LegalPanel required={modal.required} onAccepted={completeLogin} />
          )}
          {modal.kind === "report" && user && (
            <ReportForm
              postId={modal.id}
              onSent={() => {
                closeModal();
                notify("Жалоба отправлена модератору");
              }}
            />
          )}
          {modal.kind === "searches" && user && (
            <SavedSearches
              filters={filters}
              onApply={(value) => {
                navigate("feed");
                setFilters(value);
                setQuery(value.query);
                closeModal();
              }}
            />
          )}
          {modal.kind === "delete" && user && (
            <div className="delete-post-confirm">
              <p>
                Объявление исчезнет из ленты. История переписки и действий
                сохранится
              </p>
              <button
                className="button primary"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await api.deletePost(modal.id);
                    setPosts((previous) =>
                      previous.filter((post) => post.id !== modal.id),
                    );
                    closeModal();
                    setRefresh((value) => value + 1);
                    notify("Объявление удалено");
                  } catch (error) {
                    notify(
                      error instanceof Error
                        ? error.message
                        : "Не удалось удалить объявление",
                    );
                  } finally {
                    setDeleting(false);
                  }
                }}
              >
                Подтвердить удаление
              </button>
              <button className="button secondary" onClick={closeModal}>
                Отмена
              </button>
            </div>
          )}
          {modal.kind === "rules" && <HowItWorks onClose={closeModal} />}
          {modal.kind === "safety" && <SafetyRules onClose={closeModal} />}

          {modal.kind === "profile" && user && (
            <ProfilePanel
              user={user}
              myPosts={myPosts}
              saved={saved}
              closeModal={closeModal}
              go={go}
              setModal={setModal}
              onLogout={logout}
            />
          )}
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          <span>
            <Check size={18} />
          </span>
          <p>{withoutTrailingPeriods(toast)}</p>
          <button aria-label="Закрыть уведомление" onClick={() => setToast("")}>
            <X size={17} />
          </button>
        </div>
      )}
    </>
  );
}

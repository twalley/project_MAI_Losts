import { useState, type FormEvent } from "react";
import {
  MapPin,
  Check,
  Search,
  HandHeart,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import {
  buildings,
  MAX_FLOOR,
  categories,
  localDate,
  type Post,
  type User,
} from "../data";

import { API_LIMITS, locationToApi, lostAtToApi } from "../api/contract";

import { PhotoField } from "./PhotoField";
import type { SelectedPhoto } from "../photos";
import { normalizePhone, normalizeTelegram } from "../contacts";

export function PostForm({
  user,
  existing,
  onSave,
}: {
  user: User;
  existing?: Post;
  onSave: (post: Post, files: File[]) => void | Promise<void>;
}) {
  const [type, setType] = useState<"lost" | "found">(existing?.type || "found");
  const [photos, setPhotos] = useState<SelectedPhoto[]>(
    (existing?.images || []).map((preview) => ({ preview })),
  );
  const [preparingPhotos, setPreparingPhotos] = useState(false);
  const [description, setDescription] = useState(existing?.description || "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [building, setBuilding] = useState(existing?.building || "");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || preparingPhotos) return;
    const values = new FormData(event.currentTarget);
    const get = (key: string) => String(values.get(key) || "").trim();
    if (
      get("title").length < 4 ||
      get("title").length > API_LIMITS.title ||
      get("description").length < 20 ||
      get("description").length > API_LIMITS.description
    ) {
      setError("Название — от 4 до 100 символов, описание — от 20 до 2000");
      return;
    }
    if (!get("time")) {
      setError("Укажите примерное время");
      return;
    }
    const location = { building, floor: get("floor"), room: get("room") };
    try {
      locationToApi(location);
      lostAtToApi(get("date"), get("time"));
      const phone = normalizePhone(get("phone"));
      const telegram = normalizeTelegram(get("telegram"));
      setError("");
      setLoading(true);
      await onSave(
        {
          id: existing?.id || crypto.randomUUID(),
          type,
          title: get("title"),
          category: get("category") as Post["category"],
          description: get("description"),
          images: photos.map((photo) => photo.preview),
          photoIds: (existing?.images || []).flatMap((image, index) =>
            photos.some((photo) => photo.preview === image) &&
            existing?.photoIds?.[index]
              ? [existing.photoIds[index]]
              : [],
          ),
          legacyImageUrl:
            existing?.legacyImageUrl &&
            photos.some((photo) => photo.preview === existing.legacyImageUrl)
              ? existing.legacyImageUrl
              : null,
          storageLocation: get("storageLocation") || undefined,
          building,
          floor: get("floor"),
          room: get("room"),
          date: get("date"),
          time: get("time"),
          status: existing?.status || "active",
          authorId: user.id,
          author: user.name,
          email: user.email,
          phone,
          telegram,
          createdAt: existing?.createdAt || new Date().toISOString(),
        },
        photos.flatMap((photo) => (photo.file ? [photo.file] : [])),
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Не удалось сохранить объявление",
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <form onSubmit={submit} className="post-form">
      <div className="form-intro" data-type={type} aria-live="polite">
        <span>
          {type === "found" ? (
            <HandHeart size={24} strokeWidth={1.4} />
          ) : (
            <Search size={24} strokeWidth={1.4} />
          )}
        </span>
        <div>
          <h3>
            {type === "found"
              ? "Опишите найденную вещь"
              : "Опишите потерянную вещь"}
          </h3>
          <p>
            {type === "found"
              ? "Расскажите, где и когда вы её нашли. Оставьте особую примету для проверки владельца"
              : "Укажите приметы вещи и место, где вы могли её оставить — так её будет проще узнать"}
          </p>
        </div>
      </div>
      <div className="type-choice">
        <button
          type="button"
          data-type="found"
          className={type === "found" ? "selected" : ""}
          onClick={() => setType("found")}
        >
          <HandHeart size={21} />
          <strong>Я нашёл</strong>
          <span>Помогу вернуть владельцу</span>
          {type === "found" && <Check size={16} />}
        </button>
        <button
          type="button"
          data-type="lost"
          className={type === "lost" ? "selected" : ""}
          onClick={() => setType("lost")}
        >
          <Search size={21} />
          <strong>Я потерял</strong>
          <span>Ищу свою вещь</span>
          {type === "lost" && <Check size={16} />}
        </button>
      </div>
      <div className="form-grid">
        <div className="form-section-title">
          <span>01</span>
          <h3>Расскажите о вещи</h3>
        </div>
        <label className="span-two">
          Название вещи
          <input
            name="title"
            placeholder="Например, наушники Sony в чёрном чехле"
            required
            minLength={4}
            maxLength={100}
            defaultValue={existing?.title}
          />
        </label>
        <label className="span-two">
          Категория
          <select
            name="category"
            required
            defaultValue={existing?.category || ""}
          >
            <option value="" disabled>
              Выберите категорию
            </option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="span-two">
          {type === "found"
            ? "Описание найденной вещи"
            : "Описание потерянной вещи"}
          <textarea
            aria-label={
              type === "found"
                ? "Описание найденной вещи"
                : "Описание потерянной вещи"
            }
            aria-describedby="post-description-count"
            name="description"
            rows={4}
            placeholder={
              type === "found"
                ? "Что вы нашли? Опишите цвет, марку и состояние вещи. Не раскрывайте все приметы — одну из них должен назвать владелец"
                : "Что потерялось? Опишите цвет, модель, чехол, наклейки или другие приметы, по которым можно узнать вашу вещь"
            }
            required
            minLength={20}
            maxLength={API_LIMITS.description}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <small
            id="post-description-count"
            className={`description-count ${description.length > API_LIMITS.description ? "over-limit" : ""}`}
            aria-live="polite"
          >
            {description.length} / {API_LIMITS.description}
          </small>
        </label>
        <PhotoField
          photos={photos}
          onChange={setPhotos}
          onBusy={setPreparingPhotos}
          disabled={loading}
        />
        <div className="form-section-title" data-section="location">
          <span>02</span>
          <h3>
            {type === "found" ? "Где и когда нашли" : "Где и когда потеряли"}
          </h3>
        </div>
        <label>
          Корпус
          <select
            name="building"
            value={building}
            onChange={(e) => setBuilding(e.target.value)}
            required
          >
            <option value="" disabled>
              Выберите корпус
            </option>
            {buildings.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
        <label>
          Этаж
          <select name="floor" defaultValue={existing?.floor || ""} required>
            <option value="" disabled>
              Выберите этаж
            </option>
            <option value="0">Территория / улица</option>
            {Array.from({ length: MAX_FLOOR }, (_, i) => (
              <option value={String(i + 1)} key={i}>
                {i + 1} этаж
              </option>
            ))}
          </select>
        </label>
        <label className="span-two">
          Аудитория или ориентир <span className="optional">необязательно</span>
          <input
            name="room"
            placeholder="Аудитория 305, столовая, лестница…"
            maxLength={100}
            defaultValue={existing?.room}
          />
        </label>
        <label>
          {type === "found" ? "Дата находки" : "Дата потери"}
          <input
            name="date"
            type="date"
            max={localDate()}
            required
            defaultValue={existing?.date || localDate()}
          />
        </label>
        <label>
          Примерное время
          <input
            name="time"
            type="time"
            required
            defaultValue={existing?.time}
          />
        </label>
        <label className="span-two" hidden={type !== "found"}>
          Где сейчас находится вещь{" "}
          <span className="optional">необязательно</span>
          <input
            name="storageLocation"
            placeholder="Например, на вахте корпуса"
            maxLength={API_LIMITS.storageLocation}
            defaultValue={existing?.storageLocation || ""}
          />
        </label>
        <div className="span-two section-divider">
          <span className="section-number">03</span>
          <MapPin size={17} />
          <strong>Как с вами связаться</strong>
          <p>
            Почта МАИ: {user.email}. Телефон и Telegram можно не указывать.
            Контакты открываются после входа
          </p>
        </div>
        <label>
          Телефон <span className="optional">необязательно</span>
          <input
            type="tel"
            name="phone"
            aria-label="Телефон"
            autoComplete="tel"
            inputMode="tel"
            placeholder="+7 (999) 123-45-67"
            maxLength={30}
            defaultValue={existing?.phone || ""}
          />
        </label>
        <label>
          Telegram <span className="optional">необязательно</span>
          <input
            type="text"
            name="telegram"
            aria-label="Telegram"
            autoComplete="off"
            placeholder="@username или t.me/username"
            maxLength={100}
            defaultValue={existing?.telegram || ""}
          />
        </label>
      </div>
      <div className="notice">
        <ShieldCheck size={20} />
        <span>
          Передавайте вещь только после проверки принадлежности. Попросите
          назвать особую примету
        </span>
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <button
        className="button primary full"
        type="submit"
        disabled={loading || preparingPhotos}
      >
        {preparingPhotos
          ? "Подготавливаем фото…"
          : loading
            ? "Сохраняем…"
            : existing
              ? "Сохранить изменения"
              : "Опубликовать объявление"}
        <ArrowRight size={17} />
      </button>
    </form>
  );
}

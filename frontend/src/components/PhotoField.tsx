import { useState, type ChangeEvent } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import {
  PHOTO_LIMITS,
  preparePhoto,
  type SelectedPhoto,
} from "../photos";

export function PhotoField({
  photos,
  onChange,
  onBusy,
  disabled,
}: {
  photos: SelectedPhoto[];
  onChange: (photos: SelectedPhoto[]) => void;
  onBusy: (busy: boolean) => void;
  disabled: boolean;
}) {
  const [error, setError] = useState("");
  const [preparing, setPreparing] = useState(false);
  async function select(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = "";
    if (!files.length || preparing) return;
    if (photos.length + files.length > PHOTO_LIMITS.count) {
      setError("К объявлению можно прикрепить максимум 5 фотографий");
      return;
    }
    setError("");
    setPreparing(true);
    onBusy(true);
    try {
      // Sequential decoding avoids holding five full-resolution images in memory.
      const prepared: SelectedPhoto[] = [];
      const errors: string[] = [];
      for (const file of files) {
        try {
          prepared.push(await preparePhoto(file));
        } catch (error) {
          errors.push(error instanceof Error ? error.message : `Не удалось добавить «${file.name}»`);
        }
      }
      if (prepared.length) onChange([...photos, ...prepared]);
      setError(errors.join(" · "));
    } finally {
      setPreparing(false);
      onBusy(false);
    }
  }
  return (
    <fieldset className="photo-field span-two" disabled={disabled || preparing}>
      <legend>
        Фотографии{" "}
        <span className="photo-field-count">{photos.length} / {PHOTO_LIMITS.count}</span>
        <span className="optional">необязательно</span>
      </legend>
      <p className="photo-field-help" id="photo-format-help">
        Можно добавить от 1 до 5 фотографий или оставить объявление без фото.
        JPG, PNG, WebP или HEIC, до 5 МБ на файл
      </p>
      {photos.length > 0 && (
        <div className="photo-selection">
          {photos.map((photo, index) => (
            <div
              className="photo-selection-item"
              key={`${photo.file?.name || photo.preview.slice(-20)}-${index}`}
            >
              <img src={photo.preview} alt={`Фото ${index + 1}`} />
              <span>{index === 0 ? "Обложка" : `Фото ${index + 1}`}</span>
              <button
                type="button"
                className="photo-remove"
                aria-label={`Удалить фото ${index + 1}`}
                onClick={() =>
                  onChange(photos.filter((_, item) => item !== index))
                }
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
      {photos.length < PHOTO_LIMITS.count && (
        <label className="photo-picker">
          <ImagePlus size={25} />
          <span>
            <strong>
              {preparing
                ? "Подготавливаем фото…"
                : photos.length
                  ? "Добавить ещё фото"
                  : "Выбрать фотографии"}
            </strong>
            <small>С устройства · можно выбрать несколько</small>
          </span>
          <input
            type="file"
            name="files"
            multiple
            accept={PHOTO_LIMITS.accept}
            aria-label="Выбрать фотографии"
            aria-describedby="photo-format-help"
            onChange={select}
          />
        </label>
      )}
      {photos.length > 0 && (
        <small className="photo-field-help">
          Первое фото станет обложкой объявления
        </small>
      )}
      {preparing && (
        <p role="status" className="photo-field-help">
          Подготавливаем фотографии, пожалуйста, подождите
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}

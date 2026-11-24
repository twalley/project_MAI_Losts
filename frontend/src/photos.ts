export const PHOTO_LIMITS = {
  count: 5,
  bytes: 5 * 1024 * 1024,
  types: ["image/jpeg", "image/png", "image/webp"],
  accept: ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
} as const;

export type SelectedPhoto = { preview: string; file?: File };

export function validatePhotoFiles(files: File[], existingCount = 0): void {
  if (existingCount + files.length > PHOTO_LIMITS.count)
    throw new Error("К объявлению можно прикрепить максимум 5 фотографий");
  for (const file of files) {
    const extension = file.name.split(".").at(-1)?.toLowerCase();
    const expected =
      extension === "jpg" || extension === "jpeg"
        ? "image/jpeg"
        : extension === "png"
          ? "image/png"
          : extension === "webp"
            ? "image/webp"
            : "";
    if (!expected || (file.type && file.type !== expected))
      throw new Error(
        `«${file.name}»: выберите фото в формате JPG, PNG или WebP`,
      );
    if (file.size === 0 || file.size > PHOTO_LIMITS.bytes)
      throw new Error(`«${file.name}»: размер фото должен быть не больше 5 МБ`);
  }
}

// The server receives the original files; smaller previews serve the local prototype.
export function photoFilesToFormData(files: File[]): FormData {
  if (!files.length) throw new Error("Выберите фотографии для загрузки");
  validatePhotoFiles(files);
  const body = new FormData();
  files.forEach((file) => body.append("files", file, file.name));
  return body;
}

export async function preparePhoto(file: File): Promise<SelectedPhoto> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(
      `Не удалось открыть «${file.name}». Выберите другое изображение`,
    );
  }
  try {
    const scale = Math.min(1, 1100 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Браузер не смог подготовить фотографию");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let preview = canvas.toDataURL("image/webp", 0.78);
    for (
      let quality = 0.65;
      preview.length > 260000 && quality >= 0.35;
      quality -= 0.15
    )
      preview = canvas.toDataURL("image/webp", quality);
    if (preview.length > 500000)
      throw new Error(`«${file.name}»: выберите фотографию меньшего размера`);
    return { file, preview };
  } finally {
    bitmap.close();
  }
}

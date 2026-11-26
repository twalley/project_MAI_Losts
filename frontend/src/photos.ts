export const PHOTO_LIMITS = {
  count: 5,
  bytes: 5 * 1024 * 1024,
  accept: ".jpg,.jpeg,.png,.webp,.heic,.heif,image/jpeg,image/png,image/webp,image/heic,image/heif",
} as const;

export type SelectedPhoto = { preview: string; file?: File };

const MAX_DIMENSION = 1600;
// Leave room for the announcement fields and multipart headers in a 1 MiB request.
const UPLOAD_BYTES_PER_PHOTO = 192 * 1024;

function encode(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob?.size) resolve(blob);
      else reject(new Error("Браузер не смог подготовить фотографию"));
    }, type, 0.85);
  });
}

function readPreview(photo: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Не удалось создать превью фотографии"));
    reader.readAsDataURL(photo);
  });
}

export async function preparePhoto(file: File): Promise<SelectedPhoto> {
  if (!file.size) throw new Error(`«${file.name}»: файл пуст. Выберите фото ещё раз`);
  if (file.size > PHOTO_LIMITS.bytes)
    throw new Error(`«${file.name}»: размер файла превышает 5 МБ`);

  const extension = file.name.split(".").at(-1)?.toLowerCase();
  const heic = /^(heic|heif)$/.test(extension || "") || /^image\/hei[cf]$/.test(file.type);
  const standard = /^(jpe?g|png|webp)$/.test(extension || "") ||
    /^image\/(jpe?g|png|webp)$/.test(file.type);
  if (!standard && !heic)
    throw new Error(`«${file.name}»: выберите JPG, PNG, WebP или HEIC`);

  const url = URL.createObjectURL(file);
  const image = new Image();
  const canvas = document.createElement("canvas");
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error(
        heic
          ? `Не удалось открыть «${file.name}» в этом браузере. Сохраните фото как JPG и попробуйте снова`
          : `Не удалось открыть «${file.name}». Выберите другое изображение`,
      ));
      image.src = url;
    });

    const type = heic || file.type === "image/jpeg" || /^jpe?g$/.test(extension || "")
      ? "image/jpeg"
      : "image/webp";
    const longestSide = Math.max(image.naturalWidth, image.naturalHeight);
    let scale = Math.min(1, MAX_DIMENSION / longestSide);
    let blob: Blob;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Браузер не смог подготовить фотографию");
    do {
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      blob = await encode(canvas, type);
      if (blob.size <= UPLOAD_BYTES_PER_PHOTO) break;
      scale *= Math.min(0.85, Math.sqrt(UPLOAD_BYTES_PER_PHOTO / blob.size) * 0.95);
    } while (canvas.width > 1 || canvas.height > 1);

    const format = blob.type === "image/jpeg" ? "jpg" : blob.type.split("/")[1];
    const basename = file.name.replace(/\.[^.]+$/, "") || "photo";
    return {
      file: new File([blob], `${basename}.${format}`, { type: blob.type }),
      preview: await readPreview(blob),
    };
  } finally {
    URL.revokeObjectURL(url);
    canvas.width = canvas.height = 1;
  }
}

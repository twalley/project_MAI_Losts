using SkiaSharp;

namespace MAI_Losts_API.Services;

public record PreparedPhoto(string Id, string FileName, byte[] Bytes);
public sealed class PhotoService(AppPaths paths, ILogger<PhotoService> logger)
{
    private static readonly SemaphoreSlim Decoders = new(2, 2);
    public async Task<List<PreparedPhoto>> Prepare(List<IFormFile> files, int keptCount)
    {
        if (files.Count + keptCount > 5) throw new ApiProblem(400, "Не больше 5 фотографий на объявление");
        var prepared = new List<PreparedPhoto>();
        await Decoders.WaitAsync();
        try
        {
            foreach (var file in files)
            {
                if (file.Length <= 0 || file.Length > 5 * 1024 * 1024) throw new ApiProblem(400, "Размер каждого фото — до 5 МБ");
                using var input = file.OpenReadStream();
                using var codec = SKCodec.Create(input);
                if (codec == null || codec.EncodedFormat is not (SKEncodedImageFormat.Jpeg or SKEncodedImageFormat.Png or SKEncodedImageFormat.Webp)) throw new ApiProblem(400, "Выберите корректный JPG, PNG или WebP");
                var info = codec.Info;
                if (info.Width <= 0 || info.Height <= 0 || (long)info.Width * info.Height > 40_000_000 || codec.FrameCount > 1) throw new ApiProblem(400, "Выберите статичное фото с разрешением до 40 Мп");
                using var bitmap = new SKBitmap(info);
                if (codec.GetPixels(info, bitmap.GetPixels()) != SKCodecResult.Success) throw new ApiProblem(400, "Фотография повреждена или загружена не полностью");
                var swap = (int)codec.EncodedOrigin >= 5;
                var width = swap ? info.Height : info.Width; var height = swap ? info.Width : info.Height;
                var scale = Math.Min(1d, 1800d / Math.Max(width, height));
                using var surface = SKSurface.Create(new SKImageInfo(Math.Max(1, (int)(width * scale)), Math.Max(1, (int)(height * scale))));
                var canvas = surface.Canvas; canvas.Clear(SKColors.Transparent); canvas.Scale((float)scale);
                var matrix = SKMatrix.Identity;
                switch ((int)codec.EncodedOrigin)
                {
                    case 2: matrix.ScaleX = -1; matrix.TransX = info.Width; break;
                    case 3: matrix.ScaleX = -1; matrix.ScaleY = -1; matrix.TransX = info.Width; matrix.TransY = info.Height; break;
                    case 4: matrix.ScaleY = -1; matrix.TransY = info.Height; break;
                    case 5: matrix.ScaleX = 0; matrix.ScaleY = 0; matrix.SkewX = 1; matrix.SkewY = 1; break;
                    case 6: matrix.ScaleX = 0; matrix.ScaleY = 0; matrix.SkewX = -1; matrix.SkewY = 1; matrix.TransX = info.Height; break;
                    case 7: matrix.ScaleX = 0; matrix.ScaleY = 0; matrix.SkewX = -1; matrix.SkewY = -1; matrix.TransX = info.Height; matrix.TransY = info.Width; break;
                    case 8: matrix.ScaleX = 0; matrix.ScaleY = 0; matrix.SkewX = 1; matrix.SkewY = -1; matrix.TransY = info.Width; break;
                }
                canvas.Concat(in matrix); canvas.DrawBitmap(bitmap, 0, 0);
                using var image = surface.Snapshot(); using var data = image.Encode(SKEncodedImageFormat.Webp, 82);
                if (data == null) throw new ApiProblem(400, "Не удалось подготовить фотографию");
                var id = Guid.NewGuid().ToString("N"); prepared.Add(new(id, id + ".webp", data.ToArray()));
            }
            return prepared;
        }
        finally { Decoders.Release(); }
    }
    public Task Write(PreparedPhoto photo) => File.WriteAllBytesAsync(Path.Combine(paths.Uploads, photo.FileName), photo.Bytes);
    public void Delete(string fileName)
    {
        try { var file = Path.Combine(paths.Uploads, Path.GetFileName(fileName)); if (File.Exists(file)) File.Delete(file); }
        catch (IOException error) { logger.LogWarning(error, "Photo cleanup deferred"); }
    }
}

using System.Security.Claims;
using System.Text.RegularExpressions;
using MAI_Losts_API.Contracts;
using MAI_Losts_Domain.Entities;
using MAI_Losts_Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace MAI_Losts_API.Services;

public sealed class PostService(AppDbContext db, PhotoService photos)
{
    public IQueryable<Post> WithDetails => db.Posts.Include(x => x.User).Include(x => x.Photos);
    public async Task<Post> Visible(int id, ClaimsPrincipal user)
    {
        var post = await WithDetails.FirstOrDefaultAsync(x => x.PostId == id);
        var owner = user.Identity?.IsAuthenticated == true && post?.PostedUserId == user.ActorId();
        if (post == null || post.IsDeleted || (post.IsHidden && !owner && !user.IsAdmin())) throw new ApiProblem(404, "Объявление не найдено");
        return post;
    }
    public async Task<Post> Editable(int id, ClaimsPrincipal user, bool allowAdmin = true)
    {
        var post = await Visible(id, user);
        if (post.PostedUserId != user.ActorId() && !(allowAdmin && user.IsAdmin())) throw new ApiProblem(403, "Можно изменять только свои объявления");
        return post;
    }
    public static void Validate(PostInput input)
    {
        if (input.Type == null || !Enum.IsDefined(input.Type.Value) || input.Category == null || !Enum.IsDefined(input.Category.Value)) throw new ApiProblem(400, "Выберите тип и категорию");
        if (input.Title.Trim().Length is < 4 or > 100 || input.PostContent.Trim().Length is < 20 or > 2000 || input.Location.Trim().Length is < 1 or > 200) throw new ApiProblem(400, "Проверьте название, описание и место");
        if (input.LostOrFoundAt == default || input.LostOrFoundAt > DateTime.UtcNow.AddMinutes(5)) throw new ApiProblem(400, "Дата находки или потери не может быть в будущем");
        if (input.StorageLocation?.Length > 200) throw new ApiProblem(400, "Место хранения — до 200 символов");
        if (input.ImageUrl is { Length: > 0 } && (input.ImageUrl.Length > 500 || !Uri.TryCreate(input.ImageUrl, UriKind.Absolute, out var uri) || uri.Scheme != "https")) throw new ApiProblem(400, "Ссылка на фото должна использовать HTTPS");
        input.Phone = NormalizePhone(input.Phone); input.Telegram = NormalizeTelegram(input.Telegram);
    }
    private static string? NormalizePhone(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var phone = value.Trim(); var digits = Regex.Replace(phone, @"\D", "");
        if (!Regex.IsMatch(phone, @"^\+?[\d\s()\-]+$") || digits.Length is < 10 or > 15) throw new ApiProblem(400, "Проверьте номер телефона");
        return (phone.StartsWith('+') ? "+" : "") + digits;
    }
    private static string? NormalizeTelegram(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var name = Regex.Replace(value.Trim(), @"^(?:https?://)?(?:www\.)?t\.me/", "", RegexOptions.IgnoreCase).TrimStart('@').TrimEnd('/');
        if (!Regex.IsMatch(name, @"^[A-Za-z0-9_]{1,32}$")) throw new ApiProblem(400, "Проверьте username Telegram");
        return name;
    }
    public static PostInput Input(Post post) => new() { Type = post.Type, Category = post.Category, Title = post.Title, PostContent = post.PostContent, Location = post.Location, LostOrFoundAt = post.LostOrFoundAt, StorageLocation = post.StorageLocation, Phone = post.Phone, Telegram = post.Telegram, ImageUrl = post.ImageUrl };
    public static void Apply(Post post, PostInput input)
    {
        Validate(input); post.Type = input.Type!.Value; post.Category = input.Category!.Value;
        post.Title = input.Title.Trim(); post.PostContent = input.PostContent.Trim(); post.Location = input.Location.Trim();
        post.LostOrFoundAt = input.LostOrFoundAt; post.StorageLocation = string.IsNullOrWhiteSpace(input.StorageLocation) ? null : input.StorageLocation.Trim();
        post.Phone = input.Phone; post.Telegram = input.Telegram; post.ImageUrl = string.IsNullOrWhiteSpace(input.ImageUrl) ? null : input.ImageUrl;
    }
    public async Task<Post> Save(PostInput input, List<IFormFile> files, int? id, ClaimsPrincipal user)
    {
        Validate(input);
        var post = id.HasValue ? await Editable(id.Value, user, false) : new Post { PostedUserId = user.ActorId() };
        var keep = input.ImageIds ?? post.Photos.OrderBy(x => x.Position).Select(x => x.Id).ToList();
        if (keep.Distinct().Count() != keep.Count || keep.Any(photo => !post.Photos.Any(p => p.Id == photo))) throw new ApiProblem(400, "Некорректный список фотографий");
        var legacy = input.ImageUrl != null && keep.Count == 0 && files.Count == 0 ? 1 : 0;
        var prepared = await photos.Prepare(files, keep.Count + legacy);
        var removed = post.Photos.Where(p => !keep.Contains(p.Id)).ToList();
        await using var transaction = await db.Database.BeginTransactionAsync();
        try
        {
            Apply(post, input); if (prepared.Count > 0 || keep.Count > 0) post.ImageUrl = null;
            if (!id.HasValue) db.Posts.Add(post);
            await db.SaveChangesAsync();
            db.PostPhotos.RemoveRange(removed);
            for (var index = 0; index < keep.Count; index++) post.Photos.First(p => p.Id == keep[index]).Position = index;
            for (var index = 0; index < prepared.Count; index++)
            {
                await photos.Write(prepared[index]); post.Photos.Add(new PostPhoto { Id = prepared[index].Id, FileName = prepared[index].FileName, Position = keep.Count + index, PostId = post.PostId!.Value });
            }
            db.Audit(user, id.HasValue ? "Изменение объявления" : "Публикация объявления", post.Title);
            await db.SaveChangesAsync(); await transaction.CommitAsync();
        }
        catch { foreach (var item in prepared) photos.Delete(item.FileName); throw; }
        foreach (var item in removed) { photos.Delete(item.FileName); post.Photos.Remove(item); }
        post.User ??= await db.Users.FindAsync(user.ActorId()); return post;
    }
}

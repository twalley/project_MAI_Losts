using System.Text.Json;
using MAI_Losts_API.Contracts;
using MAI_Losts_API.Services;
using MAI_Losts_Domain.Entities;
using MAI_Losts_Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MAI_Losts_API.Controllers;

public enum ChangableOptions { Title, PostContent, ImageUrl, Location, StorageLocation }
public enum Options_sort { decrease, increase }
public enum Options_period { all, today, week, month }

[ApiController, Route("api/Post")]
public class PostController(AppDbContext db, PostService posts, LegalService legal) : ControllerBase
{
    [HttpGet("GetPosts")]
    public async Task<ActionResult<object>> GetPosts(
        int? UserId = null,
        string? location = null,
        PostType? type = null,
        PostStatus? status = null,
        ItemCategory? category = null,
        DateTime? FoundAt = null,
        string? search = null,
        Options_period period = Options_period.all,
        Options_sort type_sort = Options_sort.decrease,
        int Page = 1,
        int PageSize = 10,
        string scope = "public",
        string? building = null,
        string? floor = null,
        int? id = null
        )
    {
        if (!Enum.IsDefined(period) || !Enum.IsDefined(type_sort) || (type.HasValue && !Enum.IsDefined(type.Value)) || (status.HasValue && !Enum.IsDefined(status.Value)) || (category.HasValue && !Enum.IsDefined(category.Value)))
            return BadRequest(new { message = "Некорректный фильтр" });
        if (Page < 1) { Page = 1; }
        PageSize = Math.Clamp(PageSize, 1, 50);
        var query = Feed(scope);
        UserId ??= id;
        if (UserId != null) { query = query.Where(p => p.PostedUserId == UserId); }
        if (type != null) { query = query.Where(p => p.Type == type); }
        if (status != null) { query = query.Where(p => p.Status == status); }
        if (category != null) { query = query.Where(p => p.Category == category); }
        if (FoundAt != null)
        {
            var fromDay = DateTime.SpecifyKind(FoundAt.Value.Date.AddHours(-3), DateTimeKind.Utc);
            query = query.Where(p => p.LostOrFoundAt >= fromDay && p.LostOrFoundAt < fromDay.AddDays(1));
        }
        if (location != null) { query = query.Where(p => p.Location.Contains(location)); }

        query = CampusLocations.Filter(query, building, floor);
        if (!string.IsNullOrWhiteSpace(search))
        {
            string[] words = search.ToLowerInvariant().Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);
            foreach (string word in words)
            {
                query = query.Where(p => p.Title.ToLower().Contains(word) || p.PostContent.ToLower().Contains(word));
            }
        }

        if (period != Options_period.all)
        {
            DateTime from;
            if (period == Options_period.today) { from = DateTime.UtcNow.AddHours(3).Date.AddHours(-3); }
            else if (period == Options_period.week) { from = DateTime.UtcNow.AddHours(3).AddDays(-6).Date.AddHours(-3); }
            else { from = DateTime.UtcNow.AddHours(3).AddDays(-29).Date.AddHours(-3); }
            var until = DateTime.UtcNow.AddHours(3).Date.AddDays(1).AddHours(-3);
            query = query.Where(p => p.LostOrFoundAt >= from && p.LostOrFoundAt < until);
        }

        int total = await query.CountAsync();

        if (type_sort == Options_sort.increase) { query = query.OrderBy(u => u.CreatedAt).ThenBy(u => u.PostId); }
        else { query = query.OrderByDescending(u => u.CreatedAt).ThenByDescending(u => u.PostId); }
        query = query.Skip((int)Math.Min((long)(Page - 1) * PageSize, int.MaxValue)).Take(PageSize);

        var values = await query.AsNoTracking().ToListAsync();
        var items = values.Select(post => ApiSupport.PostDto(post, User.Identity?.IsAuthenticated == true && post.PostedUserId == User.ActorId()));
        return Ok(new
        {
            total,
            Page,
            PageSize,
            items
        });
    }

    [HttpGet("Mine"), Authorize]
    public async Task<IActionResult> Mine() => Ok((await posts.WithDetails.Where(p => p.PostedUserId == User.ActorId() && !p.IsDeleted).OrderByDescending(p => p.CreatedAt).ToListAsync()).Select(p => ApiSupport.PostDto(p, true)));
    [HttpGet("GetPost")]
    public async Task<IActionResult> GetPost(int id) { var post = await posts.Visible(id, User); return Ok(ApiSupport.PostDto(post, User.Identity?.IsAuthenticated == true && post.PostedUserId == User.ActorId())); }
    [HttpGet("GetPostCreator"), Authorize(Policy = "AcceptedTerms")]
    public async Task<IActionResult> Creator(int id)
    {
        var post = await posts.Visible(id, User); return Ok(new { post.User!.UserId, post.User.UserName, post.User.Email, post.Phone, post.Telegram });
    }
    [HttpPost("CreatePost"), Authorize(Policy = "AcceptedTerms")]
    public async Task<IActionResult> Create(PostInput input) => Ok(ApiSupport.PostDto(await posts.Save(input, [], null, User), true));
    [HttpPut("UpdatePost"), Authorize(Policy = "AcceptedTerms")]
    public async Task<IActionResult> Update(int id, PostInput input) => Ok(ApiSupport.PostDto(await posts.Save(input, [], id, User), true));
    [HttpPost("Publish"), Authorize(Policy = "AcceptedTerms"), Consumes("multipart/form-data"), RequestSizeLimit(30 * 1024 * 1024)]
    public async Task<IActionResult> Publish([FromForm] PublishForm form, int? id = null)
    {
        PostInput input;
        try { input = JsonSerializer.Deserialize<PostInput>(form.Data, ApiSupport.Json) ?? throw new JsonException(); }
        catch (JsonException) { return BadRequest(new { message = "Не удалось прочитать данные объявления" }); }
        if (!TryValidateModel(input)) return ValidationProblem(ModelState);
        return Ok(ApiSupport.PostDto(await posts.Save(input, form.Files, id, User), true));
    }
    [HttpDelete("DeletePost"), Authorize(Policy = "AcceptedTerms")]
    public async Task<IActionResult> Delete(int id)
    {
        var post = await posts.Editable(id, User); post.IsDeleted = true; db.Audit(User, "Удаление объявления", post.Title); await db.SaveChangesAsync(); return NoContent();
    }
    [HttpPut("ChangePostStatus"), Authorize(Policy = "AcceptedTerms")]
    public async Task<IActionResult> Status(int id, PostStatus status)
    {
        if (!Enum.IsDefined(status)) return BadRequest(new { message = "Некорректный статус" });
        var post = await posts.Editable(id, User); post.Status = status; db.Audit(User, "Статус: " + status, post.Title); await db.SaveChangesAsync(); return Ok(ApiSupport.PostDto(post, post.PostedUserId == User.ActorId()));
    }
    [HttpPut("ChangePostsType"), Authorize(Policy = "AcceptedTerms")]
    public async Task<IActionResult> Type(int id, PostType type) => await Change(id, input => input.Type = type);
    [HttpPut("ChangePostCategory"), Authorize(Policy = "AcceptedTerms")]
    public async Task<IActionResult> Category(int id, ItemCategory category) => await Change(id, input => input.Category = category);
    [HttpPut("ChangePostDate"), Authorize(Policy = "AcceptedTerms")]
    public async Task<IActionResult> Date(int id, DateTime at) => await Change(id, input => input.LostOrFoundAt = at);
    [HttpPut("ChangePost"), Authorize(Policy = "AcceptedTerms")]
    public async Task<IActionResult> Field(int id, ChangableOptions option, string? new_opt)
    {
        if (!Enum.IsDefined(option)) return BadRequest(new { message = "Неизвестное поле" });
        return await Change(id, input =>
        {
            switch (option)
            {
                case ChangableOptions.Title: input.Title = new_opt ?? ""; break;
                case ChangableOptions.PostContent: input.PostContent = new_opt ?? ""; break;
                case ChangableOptions.ImageUrl: input.ImageUrl = new_opt; break;
                case ChangableOptions.Location: input.Location = new_opt ?? ""; break;
                case ChangableOptions.StorageLocation: input.StorageLocation = new_opt; break;
            }
        });
    }
    private async Task<IActionResult> Change(int id, Action<PostInput> change)
    {
        var post = await posts.Editable(id, User, false); var input = PostService.Input(post); change(input);
        PostService.Apply(post, input); db.Audit(User, "Изменение объявления", post.Title); await db.SaveChangesAsync(); return Ok(ApiSupport.PostDto(post, post.PostedUserId == User.ActorId()));
    }
    private IQueryable<Post> Feed(string scope)
    {
        var query = posts.WithDetails.Where(post => !post.IsDeleted);
        if (scope == "public") return query.Where(post => !post.IsHidden);
        if (scope is not ("mine" or "saved")) throw new ApiProblem(400, "Неизвестный раздел объявлений");
        if (User.Identity?.IsAuthenticated != true) throw new ApiProblem(401, "Войдите в аккаунт");
        if (User.FindFirst("terms")?.Value != legal.Version) throw new ApiProblem(403, "Примите текущую редакцию соглашения");
        var actor = User.ActorId();
        return scope == "mine" ? query.Where(post => post.PostedUserId == actor)
            : query.Where(post => !post.IsHidden && db.Favorites.Any(favorite => favorite.UserId == actor && favorite.PostId == post.PostId));
    }
    [HttpGet("Stats")]
    public async Task<IActionResult> Stats(string scope = "public")
    {
        var query = Feed(scope);
        var groups = await query.Where(post => post.Status == PostStatus.Active).GroupBy(post => post.Category)
            .Select(group => new { Category = group.Key, Count = group.Count() }).ToListAsync();
        return Ok(new { Total = await query.CountAsync(), ActiveTotal = groups.Sum(group => group.Count), Categories = groups });
    }
    [HttpGet("Matches")]
    public async Task<IActionResult> Matches(int id)
    {
        var source = await posts.Visible(id, User);
        var tokens = System.Text.RegularExpressions.Regex.Split(source.Title.ToLowerInvariant(), @"[^\p{L}\p{N}]+").Where(word => word.Length > 2).Distinct().ToArray();
        var candidates = posts.WithDetails.Where(post => !post.IsDeleted && !post.IsHidden && post.Status == PostStatus.Active && post.Category == source.Category && post.Type != source.Type && post.PostId != id);
        var building = CampusLocations.Building(source.Location);
        var day = source.LostOrFoundAt.AddHours(3).Date;
        var ranked = candidates.Select(post => new
        {
            Post = post,
            Score = tokens.Count(token => post.Title.ToLower().Contains(token)) * 3
                + (post.Location == building || post.Location.StartsWith(building + " · ") ? 2 : 0)
                + (post.LostOrFoundAt >= day.AddDays(-6).AddHours(-3) && post.LostOrFoundAt < day.AddDays(7).AddHours(-3) ? 1 : 0)
        });
        var values = await ranked.Where(item => item.Score >= 3).OrderByDescending(item => item.Score).ThenByDescending(item => item.Post.CreatedAt).ThenByDescending(item => item.Post.PostId).Take(3).Select(item => item.Post).AsNoTracking().ToListAsync();
        return Ok(values.Select(post => ApiSupport.PostDto(post)));
    }
}

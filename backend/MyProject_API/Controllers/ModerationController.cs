using MAI_Losts_API.Contracts;
using MAI_Losts_API.Services;
using MAI_Losts_Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MAI_Losts_API.Controllers;

[ApiController, Route("api/Moderation"), Authorize(Roles = "Admin", Policy = "AcceptedTerms")]
public class ModerationController(AppDbContext db, PostService posts) : ControllerBase
{
    [HttpGet("Summary")]
    public async Task<IActionResult> Summary() => Ok(new { Posts = await db.Posts.CountAsync(p => !p.IsDeleted), PendingReports = await db.Reports.CountAsync(r => r.Status == "Pending"), Logs = await db.AuditEntries.CountAsync() });
    [HttpGet("Posts")]
    public async Task<IActionResult> Posts(int page = 0)
    {
        if (page < 0) return BadRequest(); var values = await posts.WithDetails.Where(p => !p.IsDeleted).OrderByDescending(p => p.CreatedAt).Skip(page * 50).Take(51).ToListAsync();
        return Ok(new { Items = values.Take(50).Select(p => ApiSupport.PostDto(p)), HasMore = values.Count > 50 });
    }
    [HttpPut("Posts/{id:int}/Visibility")]
    public async Task<IActionResult> Visibility(int id, VisibilityInput input)
    {
        var post = await posts.Visible(id, User); post.IsHidden = input.IsHidden; post.HiddenReason = input.IsHidden ? input.Reason?.Trim() ?? "Скрыто модератором" : null;
        db.Audit(User, input.IsHidden ? "Скрытие объявления" : "Возврат объявления в ленту", post.Title); await db.SaveChangesAsync(); return Ok(ApiSupport.PostDto(post));
    }
    [HttpGet("Reports")]
    public async Task<IActionResult> Reports(int page = 0)
    {
        if (page < 0) return BadRequest(); var reports = await db.Reports.Include(r => r.Post).Include(r => r.Author).OrderByDescending(r => r.Id).Skip(page * 50).Take(51).ToListAsync();
        return Ok(new { Items = reports.Take(50).Select(r => new { r.Id, r.PostId, PostTitle = r.Post.Title, Author = r.Author.UserName, r.Reason, r.Details, r.Status, r.ModeratorNote, r.CreatedAt, r.ResolvedAt }), HasMore = reports.Count > 50 });
    }
    [HttpPut("Reports/{id:int}")]
    public async Task<IActionResult> Resolve(int id, ReportResolution input)
    {
        if (input.Status is not ("Resolved" or "Rejected")) return BadRequest(new { message = "Выберите результат рассмотрения" });
        var report = await db.Reports.FindAsync(id); if (report == null) return NotFound();
        report.Status = input.Status; report.ModeratorId = User.ActorId(); report.ModeratorNote = input.Note?.Trim() ?? ""; report.ResolvedAt = DateTime.UtcNow;
        db.Audit(User, "Рассмотрение жалобы: " + input.Status, "Жалоба " + id); await db.SaveChangesAsync(); return Ok(new { report.Id, report.Status });
    }
    [HttpGet("Logs")]
    public async Task<IActionResult> Logs(int page = 0)
    {
        if (page < 0) return BadRequest(); var entries = await db.AuditEntries.OrderByDescending(l => l.Id).Skip(page * 50).Take(51).ToListAsync();
        return Ok(new { Items = entries.Take(50), HasMore = entries.Count > 50 });
    }
    [HttpGet("Export")]
    public async Task<IActionResult> Export()
    {
        var values = await posts.WithDetails.Where(p => !p.IsDeleted).OrderByDescending(p => p.CreatedAt).ToListAsync();
        var rows = new List<string[]> { new[] { "ID", "Название", "Тип", "Категория", "Статус", "Место", "Дата потери/находки (UTC)", "Автор", "Скрыто", "Опубликовано (UTC)" } };
        rows.AddRange(values.Select(p => new[] { p.PostId.ToString()!, p.Title, p.Type.ToString(), p.Category.ToString(), p.Status.ToString(), p.Location, p.LostOrFoundAt.ToString("O"), p.User?.UserName ?? "", p.IsHidden ? "Да" : "Нет", p.CreatedAt.ToString("O") }));
        db.Audit(User, "Экспорт Excel", values.Count + " объявлений"); await db.SaveChangesAsync();
        return File(XlsxExport.Create(rows), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "mai-posts.xlsx");
    }
}

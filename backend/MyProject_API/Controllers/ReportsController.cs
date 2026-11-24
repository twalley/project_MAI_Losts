using MAI_Losts_API.Contracts;
using MAI_Losts_API.Services;
using MAI_Losts_Domain.Entities;
using MAI_Losts_Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MAI_Losts_API.Controllers;

[ApiController, Route("api/Reports"), Authorize(Policy = "AcceptedTerms")]
public class ReportsController(AppDbContext db, PostService posts) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Create(ReportInput input)
    {
        var post = await posts.Visible(input.PostId, User);
        if (!new[] { "Спам или реклама", "Мошенничество", "Открытые персональные данные", "Оскорбления", "Другое" }.Contains(input.Reason)) return BadRequest(new { message = "Выберите причину жалобы" });
        if (await db.Reports.AnyAsync(r => r.PostId == input.PostId && r.AuthorId == User.ActorId() && r.Status == "Pending")) return Conflict(new { message = "Ваша жалоба на это объявление уже ожидает рассмотрения" });
        var report = new PostReport { PostId = input.PostId, AuthorId = User.ActorId(), Reason = input.Reason, Details = input.Details?.Trim() ?? "" };
        db.Reports.Add(report); db.Audit(User, "Жалоба на объявление", post.Title); await db.SaveChangesAsync(); return Ok(new { ReportId = report.Id, report.Status });
    }
}

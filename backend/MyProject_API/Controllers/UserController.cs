using MAI_Losts_API.Services;
using MAI_Losts_Domain.Entities;
using MAI_Losts_Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MAI_Losts_API.Controllers;

[ApiController, Route("api/User")]
public class UserController(AppDbContext db, PostService posts) : ControllerBase
{
    [HttpGet("GetAllUsers"), Authorize(Roles = "Admin", Policy = "AcceptedTerms")]
    public async Task<IActionResult> All() => Ok((await db.Users.OrderBy(u => u.UserId).ToListAsync()).Select(user => new { user.UserId, user.UserName, user.Role, user.CreatedAt }));
    [HttpGet("GetUser"), Authorize]
    public async Task<IActionResult> Get(int id)
    {
        if (id != User.ActorId() && !User.IsAdmin()) return Forbid();
        var user = await db.Users.FindAsync(id); return user == null ? NotFound() : Ok(ApiSupport.UserDto(user));
    }
    [HttpGet("GetUserPosts")]
    public async Task<IActionResult> UserPosts(int id)
    {
        if (!await db.Users.AnyAsync(user => user.UserId == id)) return NotFound(new { message = "Пользователь не найден" });
        var isOwner = User.Identity?.IsAuthenticated == true && User.ActorId() == id;
        return Ok((await posts.WithDetails.Where(p => p.PostedUserId == id && !p.IsDeleted && (!p.IsHidden || isOwner || User.IsInRole("Admin"))).OrderByDescending(p => p.CreatedAt).ToListAsync()).Select(p => ApiSupport.PostDto(p)));
    }
    [HttpPut("UpdateUsername"), Authorize(Policy = "AcceptedTerms")]
    public async Task<IActionResult> Rename(int id, string newUsername)
    {
        if (id != User.ActorId() && !User.IsAdmin()) return Forbid();
        var name = newUsername.Trim(); if (name.Length is < 2 or > 20) return BadRequest(new { message = "Имя — от 2 до 20 символов" });
        var user = await db.Users.FindAsync(id); if (user == null) return NotFound();
        user.UserName = name; db.Audit(User, "Изменение имени", id.ToString()); await db.SaveChangesAsync(); return Ok(ApiSupport.UserDto(user));
    }
    [HttpPut("UpgradeRole"), Authorize(Roles = "Admin", Policy = "AcceptedTerms")]
    public async Task<IActionResult> Role(int id, UserRole role_)
    {
        if (!Enum.IsDefined(role_)) return BadRequest(); var user = await db.Users.FindAsync(id); if (user == null) return NotFound();
        if (user.Role == UserRole.Admin && role_ != UserRole.Admin && await db.Users.CountAsync(u => u.Role == UserRole.Admin) <= 1) return Conflict(new { message = "Нельзя убрать последнего администратора" });
        user.Role = role_; db.Audit(User, "Изменение роли: " + role_, id.ToString()); await db.SaveChangesAsync(); return Ok(ApiSupport.UserDto(user));
    }
    [HttpDelete("DeleteUser"), Authorize(Roles = "Admin", Policy = "AcceptedTerms")]
    public async Task<IActionResult> Delete(int id)
    {
        var user = await db.Users.FindAsync(id); if (user == null) return NotFound();
        if (await db.TermsAcceptances.AnyAsync(a => a.UserId == id) || await db.Posts.AnyAsync(p => p.PostedUserId == id)) return Conflict(new { message = "Аккаунт связан с историей сервиса. Для удаления требуется отдельная процедура обработки данных" });
        db.Users.Remove(user); db.Audit(User, "Удаление пустого аккаунта", id.ToString()); await db.SaveChangesAsync(); return NoContent();
    }
}

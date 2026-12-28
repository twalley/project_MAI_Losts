using System.Text.Json;
using MAI_Losts_API.Contracts;
using MAI_Losts_API.Services;
using MAI_Losts_Domain.Entities;
using MAI_Losts_Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MAI_Losts_API.Controllers;

[ApiController, Route("api/Personal"), Authorize(Policy = "AcceptedTerms")]
public class PersonalController(AppDbContext db, PostService posts) : ControllerBase
{
    [HttpGet("Favorites")]
    public async Task<IActionResult> Favorites() => Ok(await db.Favorites.Where(f => f.UserId == User.ActorId() && !f.Post.IsDeleted && !f.Post.IsHidden).Select(f => f.PostId).ToListAsync());
    [HttpPut("Favorites/{id:int}")]
    public async Task<IActionResult> Favorite(int id)
    {
        await posts.Visible(id, User);
        if (!await db.Favorites.AnyAsync(f => f.UserId == User.ActorId() && f.PostId == id)) { db.Favorites.Add(new Favorite { UserId = User.ActorId(), PostId = id }); await db.SaveChangesAsync(); }
        return NoContent();
    }
    [HttpDelete("Favorites/{id:int}")]
    public async Task<IActionResult> Unfavorite(int id) { await db.Favorites.Where(f => f.UserId == User.ActorId() && f.PostId == id).ExecuteDeleteAsync(); return NoContent(); }
    [HttpGet("Searches")]
    public async Task<IActionResult> Searches() => Ok((await db.SavedSearches.Where(s => s.UserId == User.ActorId()).OrderByDescending(s => s.Id).ToListAsync()).Select(s => new { s.Id, s.Title, Filters = JsonSerializer.Deserialize<SearchFilters>(s.FiltersJson, ApiSupport.Json) }));
    [HttpPost("Searches")]
    public async Task<IActionResult> SaveSearch(SavedSearchInput input)
    {
        if (await db.SavedSearches.CountAsync(s => s.UserId == User.ActorId()) >= 50) return Conflict(new { message = "Можно сохранить до 50 поисков" });
        var search = new SavedSearch { UserId = User.ActorId(), Title = input.Title.Trim(), FiltersJson = JsonSerializer.Serialize(input.Filters, ApiSupport.Json) };
        db.SavedSearches.Add(search); await db.SaveChangesAsync(); return Ok(new { search.Id, search.Title, input.Filters });
    }
    [HttpDelete("Searches/{id:int}")]
    public async Task<IActionResult> DeleteSearch(int id)
    {
        var deleted = await db.SavedSearches.Where(s => s.Id == id && s.UserId == User.ActorId()).ExecuteDeleteAsync(); return deleted == 0 ? NotFound() : NoContent();
    }
}

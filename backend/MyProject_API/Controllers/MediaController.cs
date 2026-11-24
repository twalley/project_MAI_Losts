using MAI_Losts_API.Services;
using MAI_Losts_Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MAI_Losts_API.Controllers;

[ApiController]
public class MediaController(AppDbContext db, AppPaths paths) : ControllerBase
{
    [HttpGet("/uploads/{fileName}")]
    public async Task<IActionResult> Image(string fileName)
    {
        var photo = await db.PostPhotos.Include(p => p.Post).FirstOrDefaultAsync(p => p.FileName == fileName);
        var authorized = User.IsAdmin() || (User.Identity?.IsAuthenticated == true && photo?.Post.PostedUserId == User.ActorId());
        if (photo == null || ((photo.Post.IsHidden || photo.Post.IsDeleted) && !authorized)) return NotFound();
        var file = Path.Combine(paths.Uploads, Path.GetFileName(photo.FileName)); if (!System.IO.File.Exists(file)) return NotFound();
        Response.Headers.CacheControl = "private, no-store"; Response.Headers["Content-Security-Policy"] = "default-src 'none'; sandbox";
        return PhysicalFile(file, "image/webp");
    }
}

using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Serialization;
using MAI_Losts_Domain.Entities;
using MAI_Losts_Infrastructure.Data;

namespace MAI_Losts_API.Services;

public sealed class ApiProblem(int status, string message) : Exception(message)
{
    public int Status { get; } = status;
}

public static class ApiSupport
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false), new UtcDateConverter() } };
    public static int ActorId(this ClaimsPrincipal user) => int.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public static bool IsAdmin(this ClaimsPrincipal user) => user.IsInRole("Admin");
    public static void Audit(this AppDbContext db, ClaimsPrincipal actor, string action, string target) => db.AuditEntries.Add(new AuditEntry
    {
        ActorId = actor.Identity?.IsAuthenticated == true ? actor.ActorId() : null,
        Actor = actor.FindFirstValue(ClaimTypes.Email) ?? "Система",
        Action = action,
        Target = target[..Math.Min(target.Length, 300)]
    });
    public static object UserDto(User user) => new { user.UserId, user.UserName, user.Email, user.Role, user.CreatedAt, user.AcceptedTermsVersion, user.AcceptedTermsAt };
    public static object PostDto(Post post, bool includeContacts = false) => new
    {
        post.PostId,
        post.PostedUserId,
        Author = post.User?.UserName ?? "Участник МАИ",
        post.Type,
        post.Title,
        post.PostContent,
        post.Category,
        post.Location,
        post.LostOrFoundAt,
        post.Status,
        post.CreatedAt,
        post.StorageLocation,
        ImageUrl = post.Photos.OrderBy(p => p.Position).Select(p => "/uploads/" + p.FileName).FirstOrDefault() ?? post.ImageUrl,
        Images = post.Photos.OrderBy(p => p.Position).Select(p => new { ImageId = p.Id, Url = "/uploads/" + p.FileName }),
        Phone = includeContacts ? post.Phone : null,
        Telegram = includeContacts ? post.Telegram : null,
        post.IsHidden,
        HiddenReason = includeContacts ? post.HiddenReason : null,
        post.IsDeleted
    };
}

public sealed class UtcDateConverter : JsonConverter<DateTime>
{
    public override DateTime Read(ref Utf8JsonReader reader, Type type, JsonSerializerOptions options) => DateTime.Parse(reader.GetString()!, null, System.Globalization.DateTimeStyles.AssumeUniversal | System.Globalization.DateTimeStyles.AdjustToUniversal);
    public override void Write(Utf8JsonWriter writer, DateTime value, JsonSerializerOptions options) => writer.WriteStringValue(DateTime.SpecifyKind(value, DateTimeKind.Utc).ToString("O"));
}

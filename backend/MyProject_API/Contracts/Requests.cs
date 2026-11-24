using System.ComponentModel.DataAnnotations;
using MAI_Losts_Domain.Entities;

namespace MAI_Losts_API.Contracts;

public record CodeRequest([Required, EmailAddress, MaxLength(100)] string Email, [MaxLength(20)] string? UserName, string Purpose = "Register");
public record CodeVerification([Required] string ChallengeId, [Required] string Email, [Required, RegularExpression("^[0-9]{6}$")] string Code);
public record PasswordCompletion([Required] string Email, [Required] string Ticket, [Required] string Password, bool AcceptTerms, string? TermsVersion);
public record PasswordLogin([Required] string Email, [Required] string Password);
public record TermsInput(bool AcceptTerms, string Version);

public class PostInput
{
    [Required] public PostType? Type { get; set; }
    [Required, StringLength(100, MinimumLength = 4)] public string Title { get; set; } = "";
    [Required, StringLength(2000, MinimumLength = 20)] public string PostContent { get; set; } = "";
    [Required] public ItemCategory? Category { get; set; }
    [Required, MaxLength(200)] public string Location { get; set; } = "";
    public DateTime LostOrFoundAt { get; set; }
    [MaxLength(500)] public string? ImageUrl { get; set; }
    [MaxLength(200)] public string? StorageLocation { get; set; }
    [MaxLength(30)] public string? Phone { get; set; }
    [MaxLength(100)] public string? Telegram { get; set; }
    public List<string>? ImageIds { get; set; }
}

public class PublishForm
{
    [Required] public string Data { get; set; } = "";
    public List<IFormFile> Files { get; set; } = [];
}

public record MessageInput([Required, StringLength(2000, MinimumLength = 1)] string Text);
public record ReportInput(int PostId, [Required, MaxLength(100)] string Reason, [MaxLength(1000)] string? Details);
public record ReportResolution([Required] string Status, [MaxLength(500)] string? Note);
public record VisibilityInput(bool IsHidden, [MaxLength(500)] string? Reason);
public record SearchFilters([MaxLength(100)] string Query = "", [MaxLength(20)] string Type = "all", [MaxLength(50)] string Category = "", [MaxLength(200)] string Building = "", [MaxLength(2)] string Floor = "", [MaxLength(4)] string Period = "", bool ActiveOnly = true);
public record SavedSearchInput([Required, MaxLength(100)] string Title, [Required] SearchFilters Filters);

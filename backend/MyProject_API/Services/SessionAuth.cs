using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Encodings.Web;
using MAI_Losts_Domain.Entities;
using MAI_Losts_Infrastructure.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace MAI_Losts_API.Services;

public sealed class SessionAuth(IConfiguration config, IWebHostEnvironment env)
{
    public const string Scheme = "MaiSession";
    public const string Cookie = "mai.session";
    public static string Hash(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
    public static string Token() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
    public CookieOptions CookieOptions() => new()
    {
        HttpOnly = true,
        Secure = !env.IsDevelopment() || config.GetValue("Auth:SecureCookies", false),
        SameSite = config.GetValue("Auth:CrossSiteCookies", false) ? SameSiteMode.None : SameSiteMode.Lax,
        IsEssential = true,
        Path = "/",
        MaxAge = TimeSpan.FromDays(7)
    };
    public async Task Open(AppDbContext db, HttpContext context, User user)
    {
        var previous = context.Request.Cookies[Cookie];
        if (previous != null) await db.AuthSessions.Where(s => s.TokenHash == Hash(previous)).ExecuteDeleteAsync();
        var token = Token();
        db.AuthSessions.Add(new AuthSession { TokenHash = Hash(token), UserId = user.UserId!.Value, ExpiresAt = DateTime.UtcNow.AddDays(7) });
        await db.SaveChangesAsync(); context.Response.Cookies.Append(Cookie, token, CookieOptions());
    }
}

public sealed class SessionHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder, AppDbContext db)
    : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var token = Request.Cookies[SessionAuth.Cookie];
        if (token == null || token.Length != 64) return AuthenticateResult.NoResult();
        var hash = SessionAuth.Hash(token);
        var session = await db.AuthSessions.AsNoTracking().Include(s => s.User).FirstOrDefaultAsync(s => s.TokenHash == hash && s.ExpiresAt > DateTime.UtcNow);
        if (session == null || !session.User.EmailVerified) return AuthenticateResult.NoResult();
        var user = session.User;
        var identity = new ClaimsIdentity(new[] {
            new Claim(ClaimTypes.NameIdentifier, user.UserId!.Value.ToString()), new Claim(ClaimTypes.Name, user.UserName),
            new Claim(ClaimTypes.Email, user.Email), new Claim(ClaimTypes.Role, user.Role.ToString()), new Claim("terms", user.AcceptedTermsVersion ?? "")
        }, SessionAuth.Scheme);
        return AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), SessionAuth.Scheme));
    }
    protected override Task HandleChallengeAsync(AuthenticationProperties properties)
    {
        Response.StatusCode = 401; return Response.WriteAsJsonAsync(new { message = "Войдите в аккаунт" });
    }
    protected override Task HandleForbiddenAsync(AuthenticationProperties properties)
    {
        Response.StatusCode = 403; return Response.WriteAsJsonAsync(new { message = "Недостаточно прав или требуется принять текущую редакцию соглашения" });
    }
}

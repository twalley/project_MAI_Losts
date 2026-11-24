using System.Text;
using MAI_Losts_API.Contracts;
using MAI_Losts_API.Services;
using MAI_Losts_Domain.Entities;
using MAI_Losts_Infrastructure.Data;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace MAI_Losts_API.Controllers;

[ApiController, Route("api/Auth")]
public class AuthController(AppDbContext db, CodeService codes, SessionAuth sessions, LegalService legal, IAntiforgery antiforgery, IConfiguration config) : ControllerBase
{
    [HttpGet("Session")]
    public async Task<IActionResult> Session()
    {
        var user = User.Identity?.IsAuthenticated == true ? await db.Users.FindAsync(User.ActorId()) : null;
        return Ok(new
        {
            User = user == null ? null : ApiSupport.UserDto(user),
            CsrfToken = antiforgery.GetAndStoreTokens(HttpContext).RequestToken,
            TermsVersion = legal.Version,
            NeedsTermsAcceptance = user != null && user.AcceptedTermsVersion != legal.Version
        });
    }
    [HttpPost("RequestCode"), HttpPost("/api/User/SendEmail"), EnableRateLimiting("auth")]
    public async Task<IActionResult> RequestCode(CodeRequest input) => Ok(await codes.Request(input, HttpContext));
    [HttpPost("VerifyCode"), HttpPost("/api/User/CheckCode"), EnableRateLimiting("auth")]
    public async Task<IActionResult> VerifyCode(CodeVerification input) => Ok(await codes.Verify(input));

    [HttpPost("CompleteRegistration"), HttpPost("/api/User/CreateUser"), EnableRateLimiting("auth")]
    public async Task<IActionResult> Complete(PasswordCompletion input) => await CompletePassword(input, "Register");
    [HttpPost("ResetPassword"), HttpPut("/api/User/UpdatePassword"), EnableRateLimiting("auth")]
    public async Task<IActionResult> Reset(PasswordCompletion input) => await CompletePassword(input, "ResetPassword");
    private async Task<IActionResult> CompletePassword(PasswordCompletion input, string purpose)
    {
        var email = CodeService.Email(input.Email); ValidatePassword(input.Password); legal.CheckAcceptance(input.AcceptTerms, input.TermsVersion);
        await using var transaction = await db.Database.BeginTransactionAsync();
        var challenge = await codes.Consume(email, input.Ticket, purpose);
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email);
        if (purpose == "ResetPassword" && user?.EmailVerified != true) throw new ApiProblem(400, "Подтверждение почты недействительно");
        if (purpose == "Register" && user?.EmailVerified == true) throw new ApiProblem(409, "Аккаунт уже зарегистрирован");
        if (user == null) { user = new User { UserName = challenge.UserName, Email = email }; db.Users.Add(user); }
        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(input.Password); user.EmailVerified = true;
        if (purpose == "Register" && (config.GetSection("AdminEmails").Get<string[]>() ?? []).Any(a => string.Equals(a, email, StringComparison.OrdinalIgnoreCase))) user.Role = UserRole.Admin;
        user.AcceptedTermsVersion = legal.Version; user.AcceptedTermsAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        db.TermsAcceptances.Add(new TermsAcceptance { UserId = user.UserId!.Value, Version = legal.Version });
        if (purpose == "ResetPassword") await db.AuthSessions.Where(s => s.UserId == user.UserId).ExecuteDeleteAsync();
        await sessions.Open(db, HttpContext, user); await transaction.CommitAsync();
        return Ok(ApiSupport.UserDto(user));
    }
    [HttpPost("Login"), HttpPost("/api/User/Login"), EnableRateLimiting("auth")]
    public async Task<IActionResult> Login(PasswordLogin input)
    {
        var email = CodeService.Email(input.Email);
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email && u.EmailVerified);
        if (Encoding.UTF8.GetByteCount(input.Password) > 72 || user == null || !BCrypt.Net.BCrypt.Verify(input.Password, user.PasswordHash)) throw new ApiProblem(401, "Неверная почта или пароль");
        await sessions.Open(db, HttpContext, user); return Ok(ApiSupport.UserDto(user));
    }
    [HttpPost("Logout"), Authorize]
    public async Task<IActionResult> Logout()
    {
        var token = Request.Cookies[SessionAuth.Cookie];
        if (token != null) await db.AuthSessions.Where(s => s.TokenHash == SessionAuth.Hash(token)).ExecuteDeleteAsync();
        var options = sessions.CookieOptions(); options.MaxAge = null; Response.Cookies.Delete(SessionAuth.Cookie, options); return NoContent();
    }
    [HttpPost("AcceptTerms"), Authorize]
    public async Task<IActionResult> AcceptTerms(TermsInput input)
    {
        legal.CheckAcceptance(input.AcceptTerms, input.Version);
        var user = (await db.Users.FindAsync(User.ActorId()))!;
        user.AcceptedTermsVersion = legal.Version; user.AcceptedTermsAt = DateTime.UtcNow;
        db.TermsAcceptances.Add(new TermsAcceptance { UserId = User.ActorId(), Version = legal.Version }); await db.SaveChangesAsync();
        return Ok(ApiSupport.UserDto(user));
    }
    private static void ValidatePassword(string password)
    {
        if (password.Length < 8 || Encoding.UTF8.GetByteCount(password) > 72) throw new ApiProblem(400, "Пароль должен содержать минимум 8 символов и быть не длиннее 72 байт");
    }
}

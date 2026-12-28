using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using MAI_Losts_API.Contracts;
using MAI_Losts_Domain.Entities;
using MAI_Losts_Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace MAI_Losts_API.Services;

public sealed class CodeKey
{
    public byte[] Value { get; }
    public SemaphoreSlim Gate { get; } = new(1, 1);
    public CodeKey(AppPaths paths)
    {
        var file = Path.Combine(paths.Data, "otp.key");
        if (!File.Exists(file)) { File.WriteAllBytes(file, RandomNumberGenerator.GetBytes(32)); if (!OperatingSystem.IsWindows()) File.SetUnixFileMode(file, UnixFileMode.UserRead | UnixFileMode.UserWrite); }
        Value = File.ReadAllBytes(file);
    }
}

public sealed class CodeService(AppDbContext db, CodeKey key, MailService mail, IWebHostEnvironment env)
{
    public static string Email(string input)
    {
        var email = input.Trim().ToLowerInvariant();
        if (email.Length > 100 || !Regex.IsMatch(email, @"^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@mai\.education$", RegexOptions.IgnoreCase))
            throw new ApiProblem(400, "Нужна почта с доменом @mai.education");
        return email;
    }
    private string Hash(LoginChallenge challenge, string code) => Convert.ToHexString(HMACSHA256.HashData(key.Value, Encoding.UTF8.GetBytes(challenge.Id + ":" + challenge.Email + ":" + challenge.Purpose + ":" + code)));
    public async Task<object> Request(CodeRequest input, HttpContext context)
    {
        var email = Email(input.Email); var name = input.UserName?.Trim() ?? "";
        if (input.Purpose is not ("Register" or "ResetPassword")) throw new ApiProblem(400, "Неизвестное назначение кода");
        if (input.Purpose == "Register" && (name.Length < 2 || name.Length > 20)) throw new ApiProblem(400, "Имя — от 2 до 20 символов");
        var ip = context.Connection.RemoteIpAddress;
        if (mail.IsLocal && (!env.IsDevelopment() || ip == null || !IPAddress.IsLoopback(ip))) throw new ApiProblem(503, "Локальная проверка почты доступна только на этом компьютере");
        await key.Gate.WaitAsync(context.RequestAborted);
        try
        {
            var now = DateTime.UtcNow;
            if (await db.LoginChallenges.AnyAsync(c => c.Email == email && c.CreatedAt > now.AddSeconds(-30))) throw new ApiProblem(429, "Повторный код можно запросить через 30 секунд");
            var requestedFrom = ip?.ToString() ?? "unknown";
            if (await db.LoginChallenges.CountAsync(c => c.Email == email && c.CreatedAt > now.AddHours(-1)) >= 5 || await db.LoginChallenges.CountAsync(c => c.RequestedFrom == requestedFrom && c.CreatedAt > now.AddHours(-1)) >= 100) throw new ApiProblem(429, "Слишком много запросов. Попробуйте позже");
            var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email);
            if (input.Purpose == "Register" && user?.EmailVerified == true) throw new ApiProblem(409, "Аккаунт уже существует. Войдите по паролю или восстановите доступ");
            // A reset for an unknown address gets a generic response without issuing a valid code.
            var challenge = new LoginChallenge { Email = email, UserName = name, Purpose = input.Purpose, ExpiresAt = now.AddMinutes(5), RequestedFrom = requestedFrom };
            var code = RandomNumberGenerator.GetInt32(0, 1000000).ToString("D6"); challenge.CodeHash = Hash(challenge, code);
            var deliver = input.Purpose == "Register" || user?.EmailVerified == true;
            if (!deliver) challenge.ExpiresAt = now;
            db.LoginChallenges.Add(challenge); await db.SaveChangesAsync();
            if (deliver)
            {
                try { await mail.SendCode(email, code, challenge.Id, context.RequestAborted); }
                catch { db.LoginChallenges.Remove(challenge); await db.SaveChangesAsync(); throw new ApiProblem(503, "Не удалось отправить письмо. Проверьте настройки почты отправителя или попробуйте позже"); }
            }
            return new { ChallengeId = challenge.Id, ExpiresAt = now.AddMinutes(5), ResendAfterSeconds = 30, DevelopmentCode = mail.IsLocal && deliver ? code : null };
        }
        finally { key.Gate.Release(); }
    }
    public async Task<object> Verify(CodeVerification input)
    {
        var email = Email(input.Email);
        await key.Gate.WaitAsync();
        try
        {
            var challenge = await db.LoginChallenges.FirstOrDefaultAsync(c => c.Id == input.ChallengeId && c.Email == email);
            if (challenge == null || challenge.ExpiresAt <= DateTime.UtcNow || challenge.Attempts >= 5 || challenge.VerifiedAt != null)
                throw new ApiProblem(400, "Код недействителен или истёк. Запросите новый");
            challenge.Attempts++; await db.SaveChangesAsync();
            if (!CryptographicOperations.FixedTimeEquals(Convert.FromHexString(challenge.CodeHash), Convert.FromHexString(Hash(challenge, input.Code)))) throw new ApiProblem(400, "Неверный код");
            var ticket = SessionAuth.Token(); challenge.TicketHash = SessionAuth.Hash(ticket);
            challenge.VerifiedAt = DateTime.UtcNow; challenge.TicketExpiresAt = DateTime.UtcNow.AddMinutes(10);
            await db.SaveChangesAsync(); return new { Ticket = ticket, challenge.Purpose, ExpiresAt = challenge.TicketExpiresAt };
        }
        finally { key.Gate.Release(); }
    }
    public async Task<LoginChallenge> Consume(string email, string ticket, string purpose)
    {
        var hash = SessionAuth.Hash(ticket);
        var challenge = await db.LoginChallenges.FirstOrDefaultAsync(c => c.Email == email && c.TicketHash == hash && c.Purpose == purpose && c.ConsumedAt == null && c.TicketExpiresAt > DateTime.UtcNow);
        if (challenge == null) throw new ApiProblem(400, "Подтверждение почты недействительно. Запросите новый код");
        var consumed = await db.LoginChallenges.Where(c => c.Id == challenge.Id && c.ConsumedAt == null).ExecuteUpdateAsync(s => s.SetProperty(c => c.ConsumedAt, DateTime.UtcNow));
        if (consumed != 1) throw new ApiProblem(400, "Подтверждение уже использовано");
        return challenge;
    }
}

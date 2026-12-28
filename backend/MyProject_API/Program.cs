using System.Text.Json;
using System.Net;
using System.Threading.RateLimiting;
using MAI_Losts_API.Services;
using MAI_Losts_Infrastructure.Data;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);
var paths = new AppPaths(builder.Environment, builder.Configuration);
var legal = new LegalService(builder.Environment, builder.Configuration, paths);
builder.Services.AddSingleton(paths); builder.Services.AddSingleton(legal);
builder.Services.AddDbContext<AppDbContext>(options =>
{
    if (string.Equals(builder.Configuration["Database:Provider"], "Sqlite", StringComparison.OrdinalIgnoreCase))
        options.UseSqlite(builder.Configuration.GetConnectionString("Sqlite") ?? $"Data Source={Path.Combine(paths.Data, "mai.db")}").AddInterceptors(new SqliteUnicodeInterceptor());
    else options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection"));
});
builder.Services.AddDataProtection().PersistKeysToFileSystem(new DirectoryInfo(Path.Combine(paths.Data, "keys"))).SetApplicationName("MaiLostFound");
builder.Services.AddSingleton<CodeKey>(); builder.Services.AddSingleton<MailService>(); builder.Services.AddSingleton<SessionAuth>();
builder.Services.AddScoped<CodeService>(); builder.Services.AddScoped<PhotoService>(); builder.Services.AddScoped<PostService>();
builder.Services.AddAuthentication(SessionAuth.Scheme).AddScheme<AuthenticationSchemeOptions, SessionHandler>(SessionAuth.Scheme, _ => { });
builder.Services.AddAuthorization(options => options.AddPolicy("AcceptedTerms", policy => policy.RequireAuthenticatedUser().RequireClaim("terms", legal.Version)));
var crossSite = builder.Configuration.GetValue("Auth:CrossSiteCookies", false);
builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-CSRF-TOKEN"; options.Cookie.Name = "mai.csrf"; options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = crossSite ? SameSiteMode.None : SameSiteMode.Lax;
    options.Cookie.SecurePolicy = !builder.Environment.IsDevelopment() || crossSite ? CookieSecurePolicy.Always : CookieSecurePolicy.SameAsRequest;
});
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    foreach (var address in builder.Configuration.GetSection("ReverseProxy:KnownProxies").Get<string[]>() ?? [])
    {
        if (!IPAddress.TryParse(address, out var proxy)) throw new InvalidOperationException("ReverseProxy:KnownProxies должен содержать IP-адреса");
        options.KnownProxies.Add(proxy);
        if (proxy.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork) options.KnownProxies.Add(proxy.MapToIPv6());
    }
});
var origins = builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? ["http://127.0.0.1:5197", "http://localhost:5197"];
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod().AllowCredentials()));
builder.Services.Configure<FormOptions>(options => options.MultipartBodyLengthLimit = 30 * 1024 * 1024);
builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = 30 * 1024 * 1024);
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = 429;
    options.AddPolicy("auth", context => RateLimitPartition.GetFixedWindowLimiter(context.Connection.RemoteIpAddress?.ToString() ?? "unknown", _ => new FixedWindowRateLimiterOptions { PermitLimit = builder.Configuration.GetValue("RateLimits:AuthPerMinute", 20), Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    options.OnRejected = async (context, cancellation) => { context.HttpContext.Response.Headers.RetryAfter = "60"; await context.HttpContext.Response.WriteAsJsonAsync(new { message = "Слишком много попыток. Подождите минуту" }, cancellation); };
});
builder.Services.AddControllers().AddJsonOptions(options =>
{
    options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false));
    options.JsonSerializerOptions.Converters.Add(new UtcDateConverter());
});
builder.Services.AddEndpointsApiExplorer(); builder.Services.AddSwaggerGen(); builder.Services.AddOpenApi();
var app = builder.Build();
if (!app.Environment.IsDevelopment() && app.Configuration["Mail:Delivery"] == "Local") throw new InvalidOperationException("Локальная выдача кодов запрещена вне Development. Настройте SMTP");
await using (var scope = app.Services.CreateAsyncScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    if (db.Database.IsSqlite())
    {
        await db.Database.EnsureCreatedAsync();
        await db.Database.ExecuteSqlRawAsync("UPDATE Posts SET Category = 'Accessories' WHERE Category = 'Bags'");
    }
    else await db.Database.MigrateAsync();
}
if (args.Length == 2 && args[0] == "--grant-admin")
{
    var email = CodeService.Email(args[1]);
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var user = await db.Users.FirstOrDefaultAsync(user => user.Email == email && user.EmailVerified);
    if (user == null) throw new InvalidOperationException("Сначала зарегистрируйте и подтвердите этот аккаунт через сайт");
    user.Role = MAI_Losts_Domain.Entities.UserRole.Admin;
    db.AuditEntries.Add(new MAI_Losts_Domain.Entities.AuditEntry { Actor = "Администратор сервера", Action = "Назначение модератора", Target = email });
    await db.SaveChangesAsync();
    Console.WriteLine("Роль модератора назначена. Обновите страницу сайта");
    return;
}
app.Use(async (context, next) =>
{
    try { await next(context); }
    catch (ApiProblem problem) { context.Response.StatusCode = problem.Status; await context.Response.WriteAsJsonAsync(new { message = problem.Message }); }
    catch (AntiforgeryValidationException) { context.Response.StatusCode = 400; await context.Response.WriteAsJsonAsync(new { message = "Обновите страницу и повторите действие" }); }
    catch (Exception error) when (error is not OperationCanceledException)
    {
        app.Logger.LogError(error, "Request failed: {Path}", context.Request.Path);
        if (!context.Response.HasStarted) { context.Response.StatusCode = 500; await context.Response.WriteAsJsonAsync(new { message = "Не удалось выполнить действие. Попробуйте ещё раз" }); }
    }
});
app.UseForwardedHeaders();
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "same-origin";
    if (context.Request.Path.StartsWithSegments("/api")) context.Response.Headers.CacheControl = "no-store";
    await next(context);
});
if (app.Environment.IsDevelopment()) { app.UseSwagger(); app.UseSwaggerUI(); }
app.UseCors(); app.UseRateLimiter(); app.UseAuthentication(); app.UseAuthorization();
app.Use(async (context, next) =>
{
    if (context.Request.Path.StartsWithSegments("/api") && context.Request.Method is not ("GET" or "HEAD" or "OPTIONS"))
        await context.RequestServices.GetRequiredService<IAntiforgery>().ValidateRequestAsync(context);
    await next(context);
});
app.UseDefaultFiles(); app.UseStaticFiles();
app.MapControllers();
app.MapGet("/api/Health", () => Results.Ok(new { status = "ok" }));
app.MapFallback(async context =>
{
    if (context.Request.Path.StartsWithSegments("/api") || context.Request.Path.StartsWithSegments("/uploads")) { context.Response.StatusCode = 404; await context.Response.WriteAsJsonAsync(new { message = "Не найдено" }); return; }
    var file = Path.Combine(app.Environment.WebRootPath ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot"), "index.html");
    if (File.Exists(file)) { context.Response.ContentType = "text/html; charset=utf-8"; await context.Response.SendFileAsync(file); }
    else { context.Response.StatusCode = 404; await context.Response.WriteAsync("Соберите фронтенд через run-local.sh или откройте /swagger"); }
});
app.Run();
public partial class Program { }

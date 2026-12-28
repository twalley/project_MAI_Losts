using System.Security.Cryptography;
using System.Text;

namespace MAI_Losts_API.Services;

public sealed class LegalService
{
    public string Version { get; }
    public string Text { get; }
    public bool IsDraft { get; }
    public string AdminName { get; }
    public string Contact { get; }
    public LegalService(IWebHostEnvironment env, IConfiguration config, AppPaths paths)
    {
        AdminName = config["Legal:AdminName"]?.Trim() ?? "";
        Contact = config["Legal:Contact"]?.Trim() ?? "";
        IsDraft = string.IsNullOrEmpty(AdminName) || string.IsNullOrEmpty(Contact);
        Text = File.ReadAllText(Path.Combine(env.ContentRootPath, "Legal", "terms.txt"))
            .Replace("[АДМИНИСТРАТОР]", AdminName.Length > 0 ? AdminName : "Администрация сервиса (реквизиты будут добавлены)")
            .Replace("[КОНТАКТ]", Contact.Length > 0 ? Contact : "Контакт для обращений будет добавлен");
        Version = "2026-11-21-" + Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Text)))[..12].ToLowerInvariant();
        Archive(paths);
    }
    private void Archive(AppPaths paths)
    {
        var directory = Path.Combine(paths.Data, "legal");
        Directory.CreateDirectory(directory);
        var file = Path.Combine(directory, Version + ".txt");
        if (!File.Exists(file)) File.WriteAllText(file, Text);
    }
    public object Dto() => new { Version, Title = "Пользовательское соглашение", Text, IsDraft, AdminName, Contact };
    public void CheckAcceptance(bool accept, string? version)
    {
        if (!accept || version != Version) throw new ApiProblem(400, "Ознакомьтесь с текущей редакцией соглашения и подтвердите её принятие");
    }
}

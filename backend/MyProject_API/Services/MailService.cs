using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace MAI_Losts_API.Services;

public sealed class MailService(IConfiguration config, IWebHostEnvironment env, AppPaths paths)
{
    public bool IsLocal => string.Equals(config["Mail:Delivery"], "Local", StringComparison.OrdinalIgnoreCase);
    public async Task SendCode(string email, string code, string id, CancellationToken cancellation)
    {
        if (IsLocal)
        {
            if (!env.IsDevelopment()) throw new ApiProblem(503, "Почта отправителя не настроена");
            var directory = Path.Combine(paths.Data, "outbox"); Directory.CreateDirectory(directory);
            await File.WriteAllTextAsync(Path.Combine(directory, id + ".txt"), $"Получатель: {email}\nКод: {code}\nДействует 5 минут\nЛокальный режим: письмо не отправлялось\n", cancellation);
            return;
        }
        var host = config["Smtp:Host"]; var from = config["Smtp:From"] ?? config["Smtp:User"];
        if (string.IsNullOrWhiteSpace(host) || string.IsNullOrWhiteSpace(from)) throw new ApiProblem(503, "Не настроена почта отправителя. Обратитесь к администратору");
        var message = new MimeMessage();
        message.From.Add(new MailboxAddress("Потеряшки МАИ", from)); message.To.Add(MailboxAddress.Parse(email));
        message.Subject = "Код подтверждения — Потеряшки МАИ";
        message.Body = new TextPart("plain") { Text = $"Ваш код: {code}\nОн действует 5 минут. Никому не сообщайте этот код\nЕсли вы не запрашивали код, проигнорируйте письмо" };
        using var smtp = new SmtpClient { Timeout = 20000 };
        var localUnencrypted = config.GetValue("Smtp:AllowUnencryptedDevelopment", false);
        if (localUnencrypted && !env.IsDevelopment()) throw new ApiProblem(503, "Отключение TLS разрешено только для локального почтового сервера разработки");
        var security = localUnencrypted ? SecureSocketOptions.None : config.GetValue("Smtp:UseSsl", false) ? SecureSocketOptions.SslOnConnect : SecureSocketOptions.StartTls;
        await smtp.ConnectAsync(host, config.GetValue("Smtp:Port", 587), security, cancellation);
        if (!string.IsNullOrEmpty(config["Smtp:User"])) await smtp.AuthenticateAsync(config["Smtp:User"]!, config["Smtp:Password"] ?? "", cancellation);
        await smtp.SendAsync(message, cancellation); await smtp.DisconnectAsync(true, cancellation);
    }
}

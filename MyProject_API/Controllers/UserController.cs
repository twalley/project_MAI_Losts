using MAI_Losts_Domain.Entities;
using MAI_Losts_Infrastructure.Data;
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using MimeKit;
using System.Reflection;
using System.Security.Cryptography;
using BC = BCrypt.Net.BCrypt;

namespace MAI_Losts_API.Controllers
{
    public enum ChangableStringOpt
    {
        UserName,
        Email
    }

    public class CodeAttempts
    {
        public int Count { get; set; }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class UserController : ControllerBase
    {
        private readonly AppDbContext _dbContext;
        private readonly IMemoryCache _cache;
        private readonly IConfiguration _config;

        public UserController(AppDbContext dbContext, IMemoryCache cache, IConfiguration config)
        {
            _dbContext = dbContext;
            _cache = cache;
            _config = config;
        }

        private static readonly Dictionary<ChangableStringOpt, int> UserMaxLengths = new()
        {
            [ChangableStringOpt.UserName] = 20,
            [ChangableStringOpt.Email] = 100
        };
        //      vvvvv методы создания и сравнения vvvvv
        [HttpPost("CreateUser")]
        public async Task<ActionResult<object>> CreateUser([FromBody] User user)
        {
            user.Email = user.Email.Trim().ToLowerInvariant();
            bool EmailTaken = await _dbContext.Users.AnyAsync(u => u.Email == user.Email);
            if (EmailTaken) { return BadRequest($"имейл {user.Email} уже используется"); }
            if (string.IsNullOrEmpty(user.PasswordHash) || user.PasswordHash.Length < 8 || user.PasswordHash.Length > 20) { return BadRequest("пароль должен существовать или быть как минимум 8 символов"); }
            int helper = 0;
            foreach (var (option, maxLength) in UserMaxLengths)
            {
                PropertyInfo prop = typeof(User).GetProperty(option.ToString())!;
                string? value = prop.GetValue(user) as string;
                if (value != null)
                {
                    if (value.Length != 0 && value.Length <= UserMaxLengths[option])
                    {
                        helper++;
                    }
                }
                else { helper++; }
            }
            if (helper != 2)
            { return BadRequest("введены некоректное количество символов"); }
            user.PasswordHash = BC.HashPassword(user.PasswordHash);
            _dbContext.Users.Add(user); 
            await _dbContext.SaveChangesAsync();
            return Ok(new
            {
                user.UserId,
                user.Email
            });
        }
        [HttpPost("Login")]
        public async Task<ActionResult<object>> Login(string Email, string password)
        {
            Email = Email.Trim().ToLowerInvariant();
            if (!Email.EndsWith("@mai.education")) { return BadRequest("Почта должна содержать доменное имя института МАИ"); }
            var user = await _dbContext.Users
                .Where(u => u.Email == Email)
                .Select(u => new
                {
                    u.UserId,
                    u.UserName,
                    u.Role,
                    u.PasswordHash
                }).FirstOrDefaultAsync();
            if (user == null) { return Unauthorized("неверные данные для входа"); }
            if (string.IsNullOrWhiteSpace(password) || 8 > password.Length || password.Length > 20) { return Unauthorized("неверные данные для входа"); }
            bool reqs_to_log = BC.Verify(password, user.PasswordHash);
            if (reqs_to_log == false) { return Unauthorized("неверные данные для входа"); }
            return Ok(new
            {
                user.UserId,
                user.UserName,
                user.Role
            });
        }

        [HttpPost("SendEmail")]
        public async Task<ActionResult> SendEmail(string Email)
        {
            Email = Email.Trim().ToLowerInvariant();
            if (!Email.EndsWith("@mai.education")) { return BadRequest("Почта должна содержать доменное имя института МАИ"); }
            bool exist = _cache.TryGetValue("Email-Code KD" + Email, out bool? value);
            if (exist)
            {
                return StatusCode(429, "Вы слишком быстро высылаете сообщения, попробуйте через 30 секунд");
            }

            var user = await _dbContext.Users.AnyAsync(u => u.Email == Email);
            if (!user) { return BadRequest("несуществует пользователя с таким имейлом"); }
            string code = (RandomNumberGenerator.GetInt32(0, 1000000)).ToString("D6");
            var message = new MimeMessage();
            message.From.Add(new MailboxAddress("MAI Losts", _config["Smtp:User"]));
            message.To.Add(new MailboxAddress("", Email));
            message.Subject = "Код подтверждения";
            message.Body = new TextPart("plain") { Text = $"ваш код подтверждения: {code}" };

            try
            {
            using var client = new SmtpClient();
            await client.ConnectAsync("smtp.yandex.ru", 465, SecureSocketOptions.SslOnConnect);
            await client.AuthenticateAsync(_config["Smtp:User"], _config["Smtp:Password"]);
            await client.SendAsync(message);
            await client.DisconnectAsync(true);
            }
            catch (SmtpCommandException) { return BadRequest("неудалось отправить письмо на этот адрес, проверьте почту"); }
            catch (Exception) { return StatusCode(503, "Сервис временно недоступен"); }


            _cache.Set("Email-Code KD" + Email, true, TimeSpan.FromSeconds(30));
            _cache.Set("Email-Code" + Email, code, TimeSpan.FromMinutes(5));

            return Ok();
        }

        [HttpPost("CheckCode")]
        public async Task<ActionResult> CheckCode(string Email, string code)
        {
            Email = Email.Trim().ToLowerInvariant();
            if (!Email.EndsWith("@mai.education")) { return BadRequest("Почта должна содержать доменное имя института МАИ"); }
            if (code.Length != 6 || !code.All(char.IsAsciiDigit)) { return BadRequest("Код должен состоять из 6 чисел"); }
            bool found_att = _cache.TryGetValue("Email-Code info" + Email, out CodeAttempts? attempts);
            bool found = _cache.TryGetValue("Email-Code" + Email, out string? savedCode);
            bool created_q = false;

            if (!found) { return BadRequest("срок действия кода истёк"); }
            else if (!found_att) { attempts = new CodeAttempts { Count = 0 }; _cache.Set("Email-Code info" + Email, attempts, TimeSpan.FromMinutes(5)); created_q = true; }
            if (found_att || (created_q == true))
            {   
                if (attempts.Count >= 5) { return BadRequest($"вы уже изчерпали все свои попытки"); }
                if (savedCode != code) { attempts.Count++; return BadRequest($"неверный код, у ваc осталось {5 - attempts.Count}"); }
            }
            _cache.Remove("Email-Code" + Email);
            _cache.Remove("Email-Code info" + Email);
            return Ok();
        }
        //      vvvvv методы получения vvvvv
        [HttpGet("GetAllUsers")]
        public async Task<ActionResult<IEnumerable<object>>> GetAllUsers() //посмотреть всех юзеров
        {
            var users = await _dbContext.Users
                .Select(u => new
                {
                    u.UserId,
                    u.UserName,
                    u.Role,
                    u.CreatedAt
                }).ToListAsync();
            return Ok(users);
        }
        [HttpGet("GetUser")]
        public async Task<ActionResult<object>> GetUser(int id) // получение юзера по айди
        {
            var user = await _dbContext.Users
                .Where(u => u.UserId == id)
                .Select(u => new
                {
                    u.UserId,
                    u.UserName,
                    u.Email,
                    u.Role,
                    u.CreatedAt
                }).FirstOrDefaultAsync();
            if (user == null)
            {
                return NotFound($"юзер с айди{id} не найден");
            }
            return Ok(user);
        }
        [HttpGet("GetUserPosts")]
        public async Task<ActionResult<object>> GetUserPosts(int id)
        {
            var user = await _dbContext.Users
                .AnyAsync(u => u.UserId == id);
            if (!user) { return NotFound($"пользователь с айди {id} не найден"); }
            var posts = await _dbContext.Posts
                .Where(p => p.PostedUserId == id)
                .Select(p => new
                {
                    p.PostId,
                    p.Type,
                    p.Status,
                    p.CreatedAt,
                    p.Title,
                    p.PostContent,
                    p.Category,
                    p.Location,
                    p.LostOrFoundAt,
                    p.ImageUrl,
                    p.StorageLocation,
                }).ToListAsync();
            return Ok(posts);
        }
        //      vvvvv методы удаления vvvvv
        [HttpDelete("DeleteUser")]
        public async Task<IActionResult> DeleteUser(int id)
        {
            var user = await _dbContext.Users.FindAsync(id);
            if (user == null)
            {
                return NotFound($"юзер с айди{id} не найден");
            }
            _dbContext.Users.Remove(user);
            await _dbContext.SaveChangesAsync();
            return Ok($"юзер с айди {id} успешно удалён");
        }
        // vvvvv методы изменения данных vvvvv
        [HttpPut("UpdateUsername")]
        public async Task<ActionResult<object>> UpdateUsername(int id, string newUsername)
        {
            var user = await _dbContext.Users.FindAsync(id);
            if (user == null) { return NotFound($"Пользователь с ID {id} не найден"); }
            if (string.IsNullOrWhiteSpace(newUsername)) { return BadRequest("Новый ник не может быть пустым"); }
            if (newUsername.Length > 20) { return BadRequest("количество символов в новос нике не может превышать 20 символов"); }
            user.UserName = newUsername;
            await _dbContext.SaveChangesAsync();
            return Ok(new
            {
                user.UserId,
                user.UserName
            });
        }
        [HttpPut("UpdatePassword")]
        public async Task<ActionResult<object>> UpdatePassword(int id, string password)
        {
            var user = await _dbContext.Users.FindAsync(id);
            if (user == null) { return NotFound($"Пользователь с айди {id} не найден"); }
            if (string.IsNullOrWhiteSpace(password) || (password.Length < 8) || (password.Length > 20)) { return BadRequest("пароль должен существовать или быть как минимум 8 символов"); }
            user.PasswordHash = BC.HashPassword(password);
            await _dbContext.SaveChangesAsync();
            return Ok(new
            {
                user.UserId,
                user.UserName
            });
        }
        [HttpPut("UpgradeRole")]
        public async Task<ActionResult<object>> UpgradeRole(int id, UserRole role_)
        {
            var user = await _dbContext.Users.FindAsync(id);
            if (user == null) { return NotFound($"Пользователь с айди {id} не найден"); }
            user.Role = role_;
            await _dbContext.SaveChangesAsync();
            return Ok(new
            {
                user.UserId,
                user.Role
            });
        }
    }
}
using MAI_Losts_Domain.Entities;
using MAI_Losts_Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Reflection;

namespace MAI_Losts_API.Controllers
{
    public enum ChangableOptions
    {
        Title,
        PostContent,
        ImageUrl,
        Location,
        StorageLocation
    }

    public enum Options_sort
    {
        decrease,
        increase
    }
    public enum Options_period
    {
        all,
        today,
        week,
        month
    }

    [ApiController]
    [Route("api/[controller]")]
    public class PostController : ControllerBase
    {
        private readonly AppDbContext _dbContext;

        public PostController(AppDbContext dbContext)
        {
            _dbContext = dbContext;
        }

        private static readonly Dictionary<ChangableOptions, int> MaxLengths = new()
        {
            [ChangableOptions.Title] = 100,
            [ChangableOptions.PostContent] = 2000,
            [ChangableOptions.ImageUrl] = 500,
            [ChangableOptions.Location] = 200,
            [ChangableOptions.StorageLocation] = 200

        };

        //      vvvvv методы создания vvvvv
        [HttpPost("CreatePost")]
        public async Task<ActionResult<object>> CreatePost([FromBody] Post post)
        {
            bool userExist = await _dbContext.Users.AnyAsync(u => u.UserId == post.PostedUserId);
            if (!userExist) { return BadRequest($"пользователь с айди {post.PostedUserId} не найден"); }
            if (string.IsNullOrWhiteSpace(post.Title) || post.Title.Trim().Length < 4) { return BadRequest("Тайтл поста не должен быть пустым или содержать одни пробелы или содержать в себе мешьше 4 символов"); }
            if (string.IsNullOrWhiteSpace(post.PostContent)) { return BadRequest("Контент поста не должен быть пустым или содержать одни пробелы"); }
            if (post.PostContent.Trim().Length < 20) { return BadRequest("описание должно быть не короче 20 символов"); }
            if (string.IsNullOrWhiteSpace(post.Location)) { return BadRequest("Поле с указанием локации найденной вещи не должен быть пустым или содержать одни пробелы"); }
            if (post.CreatedAt < post.LostOrFoundAt) { return BadRequest($"Вещь не может быть {post.Type} позднее создания поста"); }
            int helper = 0;
            foreach (var (option, maxLength) in MaxLengths)
            {
                PropertyInfo prop = typeof(Post).GetProperty(option.ToString())!;
                string? value = prop.GetValue(post) as string;
                if (value != null)
                {
                    if (value.Length != 0 && value.Length <= MaxLengths[option])
                    {
                        helper++;
                    }
                }
                else { helper++; }
            }
            if (helper != MaxLengths.Count)
            { return BadRequest("введены некоректное количество символов"); }
            _dbContext.Posts.Add(post);
            await _dbContext.SaveChangesAsync();
            return Ok(new
            {
                post.PostId,
                post.Title,
                post.Status
            });
        }

        [HttpGet("GetPosts")]
        public async Task<ActionResult<object>> GetPosts(
            int? UserId = null,
            string? location = null,
            PostType? type = null,
            PostStatus? status = null,
            ItemCategory? category = null,
            DateTime? FoundAt = null,
            string? search = null,
            Options_period period = Options_period.all,
            Options_sort type_sort = Options_sort.decrease,
            int Page = 1,
            int PageSize = 10
            )
        {
            if (Page < 1) { Page = 1; }
            PageSize = Math.Clamp(PageSize, 1, 50);
            var query = _dbContext.Posts.AsQueryable();
            if (UserId != null) { query = query.Where(p => p.PostedUserId == UserId); }
            if (type != null) { query = query.Where(p => p.Type == type); }
            if (status != null) { query = query.Where(p => p.Status == status); }
            if (category != null) { query = query.Where(p => p.Category == category); }
            if (FoundAt != null) { query = query.Where(p => p.LostOrFoundAt.Date == FoundAt.Value.Date); }
            if (location != null) { query = query.Where(p => p.Location.Contains(location)); }

            if (!string.IsNullOrWhiteSpace(search)) 
            {
                string[] words = search.Split(' ', StringSplitOptions.RemoveEmptyEntries);
                foreach (string word in words)
                {
                    query = query.Where(p => p.Title.Contains(word) || p.PostContent.Contains(word));
                }
            }

            if (period != Options_period.all)
            {
                DateTime from;
                if (period == Options_period.today) { from = DateTime.UtcNow.AddHours(3).Date; }
                else if (period == Options_period.week) { from = DateTime.UtcNow.AddHours(3).AddDays(-6).Date; }
                else { from = DateTime.UtcNow.AddHours(3).AddDays(-29).Date; }
                query = query.Where(p => p.LostOrFoundAt >= from);
            }

            int total = await query.CountAsync();

            if (type_sort == Options_sort.increase) { query = query.OrderBy(u => u.CreatedAt); }
            else { query = query.OrderByDescending(u => u.CreatedAt); }
            query = query.Skip((Page - 1) * PageSize).Take(PageSize);

            var posts = await query
                .Select(u => new
                {
                    u.PostId,
                    u.Status,
                    u.PostedUserId,
                    u.Type,
                    u.Title,
                    u.PostContent,
                    u.Category,
                    u.Location,
                    u.LostOrFoundAt,
                    u.ImageUrl,
                    u.StorageLocation,
                    u.CreatedAt
                }).ToListAsync();
            return Ok(new 
            {
                total,
                Page,
                PageSize,
                items = posts
            });
        }

        [HttpGet("GetPost")]
        public async Task<ActionResult<object>> GetPost(int id)
        {
            var post = await _dbContext.Posts
                .Where(u => u.PostId == id)
                .Select(u => new
                {
                    u.PostId,
                    u.Status,
                    u.PostedUserId,
                    u.Type,
                    u.Title,
                    u.PostContent,
                    u.Category,
                    u.Location,
                    u.LostOrFoundAt,
                    u.ImageUrl,
                    u.StorageLocation,
                    u.CreatedAt
                }).FirstOrDefaultAsync();
            if (post == null)
            {
                return NotFound($"поcт с айди{id} не найден");
            }
            return Ok(post);
        }
        [HttpGet("GetPostCreator")]
        public async Task<ActionResult<object>> GetPostCreator(int id)
        {
            var creator = await _dbContext.Posts
                .Where(p => p.PostId == id)
                .Select(p => new
                {
                    p.User!.UserId,
                    p.User.UserName,
                    p.User.Email,
                    p.User.Role,
                    p.User.CreatedAt
                }).FirstOrDefaultAsync();
            if (creator == null)
            {
                return NotFound($"поcт с айди {id} не найден");
            }
            return Ok(creator);
        }
        //      vvvvv методы удаления vvvvv
        [HttpDelete("DeletePost")]
        public async Task<IActionResult> DeletePost(int id)
        {
            var post = await _dbContext.Posts.FindAsync(id);
            if (post == null) 
            { return NotFound($"поcт с айди{id} не найден"); }
            _dbContext.Posts.Remove(post);
            await _dbContext.SaveChangesAsync();
            return Ok($"пост с айди {id} успешно удалён");
        }
        // vvvvv методы изменения vvvvv
        [HttpPut("ChangePostsType")]
        public async Task<ActionResult<object>> ChangePostType(int id, PostType type)
        {
            var post = await _dbContext.Posts.FindAsync(id);
            if (post == null) { return NotFound($"пост с айди {id} не найден"); }
            post.Type = type;
            await _dbContext.SaveChangesAsync();
            return Ok(new
            {
                post.PostId,
                post.Type
            });
        }

        [HttpPut("ChangePostCategory")]
        public async Task<ActionResult<object>> ChangePostCategory(int id, ItemCategory category)
        {
            var post = await _dbContext.Posts.FindAsync(id);
            if (post == null) { return NotFound($"пост с айди {id} не найден"); }
            post.Category = category;
            await _dbContext.SaveChangesAsync();
            return Ok(new
            {
                post.PostId,
                post.Category
            });
        }

        [HttpPut("ChangePostStatus")]
        public async Task<ActionResult<object>> ChangePostStatus(int id, PostStatus status)
        {
            var post = await _dbContext.Posts.FindAsync(id);
            if (post == null) { return NotFound($"пост с айди {id} не найден"); }
            post.Status = status;
            await _dbContext.SaveChangesAsync();
            return Ok(new
            {
                post.PostId,
                post.Status
            });
        }

        [HttpPut("ChangePostDate")]
        public async Task<ActionResult<object>> ChangePostDate(int id, DateTime at)
        {
            var post = await _dbContext.Posts.FindAsync(id);
            if (post == null) { return NotFound($"пост с айди {id} не найден"); }
            if (post.CreatedAt < at) { return BadRequest("время создания поста не может превышать время нахождения предмета"); }
            post.LostOrFoundAt = at;
            await _dbContext.SaveChangesAsync();
            return Ok(new
            {
                post.PostId,
                post.LostOrFoundAt,
            });
        }

        [HttpPut("ChangePost")]
        public async Task<ActionResult<object>> ChangePost(int id, ChangableOptions option, string new_opt)
        {
            var post = await _dbContext.Posts.FindAsync(id);
            if (post == null) { return NotFound($"пост с айди {id} не найден"); }
            if (string.IsNullOrWhiteSpace(new_opt)) { return BadRequest("Значение не может быть пустым"); }
            if (option == ChangableOptions.Title && new_opt.Trim().Length < 4) { return BadRequest("название должно быть не короче 4 символов"); }
            if (option == ChangableOptions.PostContent && new_opt.Trim().Length < 20) { return BadRequest("описание должно быть не короче 20 символов"); }
            PropertyInfo prop = typeof(Post).GetProperty(option.ToString())!;
            prop.SetValue(post, new_opt);
            await _dbContext.SaveChangesAsync();
            return Ok(new 
            {
                post.PostId,
                option = option.ToString(),
                value = new_opt,
            });
        }
    }
}
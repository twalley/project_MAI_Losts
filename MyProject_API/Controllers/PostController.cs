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

    public enum Options_to_filt
    {
        PostedUserId,
        Type,
        Category,
        Status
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
            [ChangableOptions.PostContent] = 500,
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
            if (string.IsNullOrWhiteSpace(post.Title)) { return BadRequest("Тайтл поста не должен быть пустым или содержать одни пробелы"); }
            if (string.IsNullOrWhiteSpace(post.PostContent)) { return BadRequest("Контент поста не должен быть пустым или содержать одни пробелы"); }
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
        public async Task<ActionResult<IEnumerable<object>>> GetPosts(
            int? Id = null,
            string? location = null,
            PostType? type = null,
            PostStatus? status = null,
            ItemCategory? category = null,
            DateTime? FoundAt = null
            )
        {
            var query = _dbContext.Posts.AsQueryable();
            if (Id != null) { query = query.Where(p => p.PostedUserId == Id); }
            if (type != null) { query = query.Where(p => p.Type == type); }
            if (status != null) { query = query.Where(p => p.Status == status); }
            if (category != null) { query = query.Where(p => p.Category == category); }
            if (FoundAt != null) { query = query.Where(p => p.LostOrFoundAt.Date == FoundAt.Value.Date); }
            if (location != null) { query = query.Where(p => p.Location.Contains(location)); }
            var posts = await query
                .OrderByDescending(u => u.CreatedAt)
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
                    u.StorageLocation
                }).ToListAsync();
            return Ok(posts);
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
                    u.StorageLocation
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
        [HttpDelete("DeleteAllPosts")]
        public async Task<IActionResult> DeleteAllPosts()
        {
            var AllPosts = await _dbContext.Posts.ToListAsync();
            _dbContext.RemoveRange(AllPosts);
            await _dbContext.SaveChangesAsync();
            return Ok("Все посты удалены");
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
            if (new_opt.Length > MaxLengths[option]) { return BadRequest($"{option} может быть максимум {MaxLengths[option]}"); }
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
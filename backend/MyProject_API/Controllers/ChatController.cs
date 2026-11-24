using MAI_Losts_API.Contracts;
using MAI_Losts_API.Services;
using MAI_Losts_Domain.Entities;
using MAI_Losts_Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MAI_Losts_API.Controllers;

[ApiController, Route("api/Chat"), Authorize(Policy = "AcceptedTerms")]
public class ChatController(AppDbContext db, PostService posts) : ControllerBase
{
    private IQueryable<Conversation> Own => db.Conversations.Where(c => c.StarterId == User.ActorId() || c.OwnerId == User.ActorId());
    [HttpPost("Start")]
    public async Task<IActionResult> Start(int postId)
    {
        var post = await posts.Visible(postId, User);
        if (post.PostedUserId == User.ActorId()) throw new ApiProblem(400, "Нельзя начать чат с самим собой. Входящие диалоги доступны в разделе сообщений");
        var conversation = await db.Conversations.FirstOrDefaultAsync(c => c.PostId == postId && c.StarterId == User.ActorId());
        if (conversation == null)
        {
            conversation = new Conversation { PostId = postId, OwnerId = post.PostedUserId, StarterId = User.ActorId() }; db.Conversations.Add(conversation);
            try { await db.SaveChangesAsync(); } catch (DbUpdateException) { db.ChangeTracker.Clear(); conversation = await db.Conversations.SingleAsync(c => c.PostId == postId && c.StarterId == User.ActorId()); }
        }
        return Ok(new { ConversationId = conversation.Id });
    }
    [HttpGet("Conversations")]
    public async Task<IActionResult> Conversations(int page = 0)
    {
        if (page < 0) return BadRequest();
        var query = Own.Include(c => c.Post).ThenInclude(p => p.Photos).Include(c => c.Post).ThenInclude(p => p.User).Include(c => c.Starter).Include(c => c.Owner);
        var conversations = await query.OrderByDescending(c => db.ChatMessages.Where(m => m.ConversationId == c.Id).OrderByDescending(m => m.Id).Select(m => (int?)m.Id).FirstOrDefault() ?? 0).ThenByDescending(c => c.Id).Skip(page * 50).Take(51).ToListAsync();
        var ids = conversations.Select(c => c.Id).ToList();
        var lastIds = await db.ChatMessages.Where(m => ids.Contains(m.ConversationId)).GroupBy(m => m.ConversationId).Select(g => g.Max(m => m.Id)).ToListAsync();
        var last = (await db.ChatMessages.Where(m => lastIds.Contains(m.Id)).ToListAsync()).ToDictionary(m => m.ConversationId);
        return Ok(new
        {
            Items = conversations.Take(50).Select(c => new
            {
                ConversationId = c.Id,
                Post = ApiSupport.PostDto(c.Post),
                PartnerId = c.OwnerId == User.ActorId() ? c.StarterId : c.OwnerId,
                PartnerName = c.OwnerId == User.ActorId() ? c.Starter.UserName : c.Owner.UserName,
                LastMessage = last.GetValueOrDefault(c.Id)?.Text,
                UpdatedAt = last.GetValueOrDefault(c.Id)?.CreatedAt ?? c.CreatedAt
            }),
            HasMore = conversations.Count > 50
        });
    }
    [HttpGet("Messages")]
    public async Task<IActionResult> Messages(int conversationId, int? beforeId = null)
    {
        if (!await Own.AnyAsync(c => c.Id == conversationId)) return NotFound();
        var query = db.ChatMessages.Where(m => m.ConversationId == conversationId);
        if (beforeId.HasValue) query = query.Where(m => m.Id < beforeId);
        var messages = await query.Include(m => m.Sender).OrderByDescending(m => m.Id).Take(101).ToListAsync();
        var items = messages.Take(100).OrderBy(m => m.Id).Select(m => new { MessageId = m.Id, m.SenderId, SenderName = m.Sender.UserName, m.Text, m.CreatedAt });
        return Ok(new { Items = items, HasMore = messages.Count > 100 });
    }
    [HttpPost("Messages")]
    public async Task<IActionResult> Send(int conversationId, MessageInput input)
    {
        var conversation = await Own.Include(c => c.Post).FirstOrDefaultAsync(c => c.Id == conversationId);
        if (conversation == null) return NotFound();
        if (conversation.Post.IsDeleted) return Conflict(new { message = "Объявление удалено. История чата доступна для чтения" });
        var text = input.Text.Trim(); if (text.Length is < 1 or > 2000) return BadRequest(new { message = "Сообщение — от 1 до 2000 символов" });
        var message = new ChatMessage { ConversationId = conversationId, SenderId = User.ActorId(), Text = text }; db.ChatMessages.Add(message); await db.SaveChangesAsync();
        return Ok(new { MessageId = message.Id, message.SenderId, SenderName = User.Identity!.Name, message.Text, message.CreatedAt });
    }
}

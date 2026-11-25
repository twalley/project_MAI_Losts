using MAI_Losts_Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MAI_Losts_Infrastructure.Data;

public partial class AppDbContext
{
    public DbSet<PostPhoto> PostPhotos => Set<PostPhoto>();
    public DbSet<Conversation> Conversations => Set<Conversation>();
    public DbSet<ChatMessage> ChatMessages => Set<ChatMessage>();
    public DbSet<PostReport> Reports => Set<PostReport>();
    public DbSet<AuditEntry> AuditEntries => Set<AuditEntry>();
    public DbSet<Favorite> Favorites => Set<Favorite>();
    public DbSet<SavedSearch> SavedSearches => Set<SavedSearch>();
    public DbSet<LoginChallenge> LoginChallenges => Set<LoginChallenge>();
    public DbSet<AuthSession> AuthSessions => Set<AuthSession>();
    public DbSet<TermsAcceptance> TermsAcceptances => Set<TermsAcceptance>();

    private static void ConfigureFeatures(ModelBuilder model)
    {
        model.Entity<User>().Property(x => x.AcceptedTermsVersion).HasMaxLength(64);
        model.Entity<Post>().Property(x => x.Phone).HasMaxLength(20);
        model.Entity<Post>().Property(x => x.Telegram).HasMaxLength(32);
        model.Entity<Post>().Property(x => x.HiddenReason).HasMaxLength(500);
        model.Entity<PostPhoto>(e => {
            e.HasKey(x => x.Id); e.Property(x => x.Id).HasMaxLength(32);
            e.Property(x => x.FileName).HasMaxLength(80);
            e.HasOne(x => x.Post).WithMany(x => x.Photos).HasForeignKey(x => x.PostId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(x => new { x.PostId, x.Position });
        });
        model.Entity<Conversation>(e => {
            e.HasKey(x => x.Id);
            e.HasIndex(x => new { x.PostId, x.StarterId }).IsUnique();
            e.HasOne(x => x.Post).WithMany().HasForeignKey(x => x.PostId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Starter).WithMany().HasForeignKey(x => x.StarterId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerId).OnDelete(DeleteBehavior.Restrict);
        });
        model.Entity<ChatMessage>(e => {
            e.HasKey(x => x.Id); e.Property(x => x.Text).IsRequired().HasMaxLength(2000);
            e.HasIndex(x => new { x.ConversationId, x.Id });
            e.HasOne(x => x.Conversation).WithMany().HasForeignKey(x => x.ConversationId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Sender).WithMany().HasForeignKey(x => x.SenderId).OnDelete(DeleteBehavior.Restrict);
        });
        model.Entity<PostReport>(e => {
            e.HasKey(x => x.Id); e.Property(x => x.Reason).HasMaxLength(100);
            e.Property(x => x.Details).HasMaxLength(1000); e.Property(x => x.Status).HasMaxLength(20);
            e.Property(x => x.ModeratorNote).HasMaxLength(500);
            e.HasOne(x => x.Post).WithMany().HasForeignKey(x => x.PostId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Author).WithMany().HasForeignKey(x => x.AuthorId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.PostId, x.AuthorId, x.Status });
        });
        model.Entity<AuditEntry>(e => {
            e.HasKey(x => x.Id); e.Property(x => x.Actor).HasMaxLength(100);
            e.Property(x => x.Action).HasMaxLength(100); e.Property(x => x.Target).HasMaxLength(300);
        });
        model.Entity<Favorite>(e => {
            e.HasKey(x => new { x.UserId, x.PostId });
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Post).WithMany().HasForeignKey(x => x.PostId).OnDelete(DeleteBehavior.Restrict);
        });
        model.Entity<SavedSearch>(e => {
            e.HasKey(x => x.Id); e.Property(x => x.Title).HasMaxLength(100);
            e.Property(x => x.FiltersJson).HasMaxLength(2000);
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });
        model.Entity<LoginChallenge>(e => {
            e.HasKey(x => x.Id); e.Property(x => x.Id).HasMaxLength(32);
            e.Property(x => x.Email).HasMaxLength(100); e.Property(x => x.UserName).HasMaxLength(20);
            e.Property(x => x.Purpose).HasMaxLength(20); e.Property(x => x.CodeHash).HasMaxLength(64);
            e.Property(x => x.TicketHash).HasMaxLength(64); e.Property(x => x.RequestedFrom).HasMaxLength(100);
            e.HasIndex(x => new { x.Email, x.CreatedAt });
        });
        model.Entity<AuthSession>(e => {
            e.HasKey(x => x.TokenHash); e.Property(x => x.TokenHash).HasMaxLength(64);
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });
        model.Entity<TermsAcceptance>(e => {
            e.HasKey(x => x.Id); e.Property(x => x.Version).HasMaxLength(64);
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}

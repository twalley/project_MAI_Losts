using Microsoft.EntityFrameworkCore;
using MAI_Losts_Domain.Entities;

namespace MAI_Losts_Infrastructure.Data
{
    public partial class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<User> Users { get; set; } = null!;
        public DbSet<Post> Posts { get; set; } = null!;

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<User>(entity =>
            {
                entity.HasKey(user => user.UserId);
                entity.Property(user => user.UserId).ValueGeneratedOnAdd();

                entity.Property(user => user.UserName).IsRequired().HasMaxLength(20);
                entity.HasIndex(user => user.UserName);

                entity.Property(user => user.Email).IsRequired().HasMaxLength(100);
                entity.HasIndex(user => user.Email).IsUnique();

                entity.Property(user => user.PasswordHash).IsRequired().HasMaxLength(256);

                entity.Property(user => user.Role).HasConversion<string>().HasMaxLength(20);

                entity.Property(user => user.CreatedAt).IsRequired();
            });

            modelBuilder.Entity<Post>(entity =>
            {
                entity.HasKey(post => post.PostId);
                entity.Property(post => post.PostId).ValueGeneratedOnAdd();

                entity.HasOne(post => post.User)
                      .WithMany(user => user.Posts)
                      .HasForeignKey(post => post.PostedUserId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.Property(post => post.Type).HasConversion<string>().HasMaxLength(20);
                entity.Property(post => post.Category).HasConversion<string>().HasMaxLength(20);
                entity.Property(post => post.Status).HasConversion<string>().HasMaxLength(20);

                entity.Property(post => post.Title).IsRequired().HasMaxLength(100);

                entity.Property(post => post.PostContent).IsRequired().HasMaxLength(2000);

                entity.Property(post => post.Location).IsRequired().HasMaxLength(200);

                entity.Property(post => post.StorageLocation).HasMaxLength(200);

                entity.Property(post => post.ImageUrl).HasMaxLength(500);

                entity.Property(post => post.LostOrFoundAt).IsRequired();
                entity.Property(post => post.CreatedAt).IsRequired();

                entity.HasIndex(post => new { post.Type, post.Status });
            });
            ConfigureFeatures(modelBuilder);
        }
    }
}

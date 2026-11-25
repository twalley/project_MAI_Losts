using Microsoft.EntityFrameworkCore;
using MAI_Losts_Domain.Entities;

namespace MAI_Losts_Infrastructure.Data
{
    public partial class AppDbContext : DbContext
    {
        // Подключение к БД
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        // Подтяжка таблиц
        public DbSet<User> Users { get; set; } = null!;
        public DbSet<Post> Posts { get; set; } = null!;

        // Настройка моделей
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // <-- Юзеры -->
            modelBuilder.Entity<User>(entity =>
            {
                // Айдишник юзера
                entity.HasKey(user => user.UserId);
                entity.Property(user => user.UserId).ValueGeneratedOnAdd();

                // Юзернейм: обязателен, до 20 символов
                entity.Property(user => user.UserName).IsRequired().HasMaxLength(20);
                entity.HasIndex(user => user.UserName);

                // Почта: обязательна, до 100 символов, повторяться не может
                entity.Property(user => user.Email).IsRequired().HasMaxLength(100);
                entity.HasIndex(user => user.Email).IsUnique();

                // Хеш пароля: обязателен, 256 символов с запасом под любой алгоритм хеширования
                entity.Property(user => user.PasswordHash).IsRequired().HasMaxLength(256);

                // Роль хранится в базе строкой ("User" / "Admin"), а не числом
                entity.Property(user => user.Role).HasConversion<string>().HasMaxLength(20);

                entity.Property(user => user.CreatedAt).IsRequired();
            });

            // <-- Посты -->
            modelBuilder.Entity<Post>(entity =>
            {
                // Айдишник поста
                entity.HasKey(post => post.PostId);
                entity.Property(post => post.PostId).ValueGeneratedOnAdd();

                // Связь с автором: у юзера много постов, при удалении юзера удаляются и его посты
                entity.HasOne(post => post.User)
                      .WithMany(user => user.Posts)
                      .HasForeignKey(post => post.PostedUserId)
                      .OnDelete(DeleteBehavior.Cascade);

                // Тип (потерял / нашёл), категория и статус хранятся строками
                entity.Property(post => post.Type).HasConversion<string>().HasMaxLength(20);
                entity.Property(post => post.Category).HasConversion<string>().HasMaxLength(20);
                entity.Property(post => post.Status).HasConversion<string>().HasMaxLength(20);

                // Заголовок: обязателен, до 100 символов
                entity.Property(post => post.Title).IsRequired().HasMaxLength(100);

                // Текст поста: обязателен, до 2000 символов
                entity.Property(post => post.PostContent).IsRequired().HasMaxLength(2000);

                // Где потеряли / нашли: обязательно, до 200 символов
                entity.Property(post => post.Location).IsRequired().HasMaxLength(200);

                // Где сейчас лежит найденная вещь (необязательно)
                entity.Property(post => post.StorageLocation).HasMaxLength(200);

                // Ссылка на картинку (необязательно)
                entity.Property(post => post.ImageUrl).HasMaxLength(500);

                entity.Property(post => post.LostOrFoundAt).IsRequired();
                entity.Property(post => post.CreatedAt).IsRequired();

                // Индекс для быстрого поиска по типу и статусу (например, все активные "найденные")
                entity.HasIndex(post => new { post.Type, post.Status });
            });
            ConfigureFeatures(modelBuilder);
        }
    }
}

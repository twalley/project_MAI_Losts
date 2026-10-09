using Microsoft.EntityFrameworkCore;
using MAI_Losts_Domain.Entities;

namespace MAI_Losts_Infrastructure.Data
{
    public class AppDbContext : DbContext
    {
        // Подключение к БД
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        // Подтяжка таблиц
        public DbSet<User> Users { get; set; } = null!;
        public DbSet<Post> Posts { get; set; } = null!;

        // Настройка моделей
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // Настройки отдельных таблиц
            modelBuilder.Entity<User>(entity =>
            {
                // <-- Настройки объекта -->
                entity.HasKey(user => user.UserId); // Айдишник юзера (Так же задаёт таблице пронумерованный вид типо как "1 Паша" 1 - айдишник юзера; Паша - имя юзера. Если добавится второй пользователь то у него айдишник будет 2 тоесть будет чтото типо 2 Нагибатор)

                entity.Property(user => user.UserName).IsRequired().HasMaxLength(20); // Юзернейм (ограничен 20 символами(HasMaxLength) и обязательно должен быть(IsRequired))
                
                entity.Property(user => user.Password).IsRequired().HasMaxLength(100); // Пароль (ограничен 100 символами(HasMaxLength) и обязательно должен быть(IsRequired))
            });

            modelBuilder.Entity<Post>(entity =>
            {
                entity.HasKey(post => post.PostId); // Айдишник поста(таже тема как и с айдишником юзера)

                // Айдишник опубликовавшего юзера
                entity.HasOne(post => post.User)
                      .WithMany(user => user.Posts)
                      .HasForeignKey(post => post.PostedUserId);
                
                entity.Property(post => post.PostContent).IsRequired().HasMaxLength(500); // Контент содержащийся в посте. Ограничение 500 символов и обязательно
            });
        }
    }
}
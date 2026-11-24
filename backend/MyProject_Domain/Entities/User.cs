using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace MAI_Losts_Domain.Entities
{
    public enum UserRole { User, Admin }
    public class User
    {
        [JsonIgnore]
        public int?                            UserId { get; set; }
        public string                          UserName { get; set; } = "";
        public string                          Email { get; set; } = "";
        [JsonIgnore] public string             PasswordHash { get; set; } = "";
        [JsonIgnore] public UserRole           Role { get; set; } = UserRole.User;
        [JsonIgnore] public DateTime           CreatedAt { get; set; } = DateTime.UtcNow;
        public bool EmailVerified { get; set; }
        public string? AcceptedTermsVersion { get; set; }
        public DateTime? AcceptedTermsAt { get; set; }
        [JsonIgnore] public ICollection<Post>? Posts { get; set; } = new List<Post>();
    }
}

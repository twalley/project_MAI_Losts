using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace MAI_Losts_Domain.Entities
{
    public class User
    {
        public int UserId { get; set; }
        public string UserName { get; set; }
        public string Password { get; set; }
        [JsonIgnore]
        public ICollection<Post>? Posts { get; set; } = new List<Post>();
    }
}

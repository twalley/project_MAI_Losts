using System.Text.Json.Serialization;

namespace MAI_Losts_Domain.Entities
{
    public class Post
    {
        public int PostId { get; set; }
        public int PostedUserId { get; set; }
        public string PostContent { get; set; }
        [JsonIgnore]
        public User? User { get; set; }
    }
}

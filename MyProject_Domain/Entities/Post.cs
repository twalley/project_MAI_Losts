using System.Text.Json.Serialization;

namespace MAI_Losts_Domain.Entities
{
    public enum PostType { Lost, Found }
    public enum PostStatus { 
        Active,
        Returned,
        Closed }
    public enum ItemCategory { 
        Electronics,
        Documents,
        Keys,
        Clothes,
        Accessories,
        Other }
    public class Post
    {
        [JsonIgnore] public int?         PostId { get; set; }
        public int                       PostedUserId { get; set; }

        public PostType                  Type { get; set; }
        public string                    Title { get; set; }
        public string                    PostContent { get; set; }
        public ItemCategory              Category { get; set; }
        public string                    Location { get; set; }
        public DateTime                  LostOrFoundAt { get; set; }
        public string?                   ImageUrl { get; set; }
        public string?                   StorageLocation { get; set; }


        [JsonIgnore] public PostStatus   Status { get; set; } = PostStatus.Active;
        [JsonIgnore] public DateTime     CreatedAt { get; set; } = DateTime.UtcNow;
        [JsonIgnore] public User?        User { get; set; }
    }
}

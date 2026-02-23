using System.ComponentModel.DataAnnotations;

namespace KLine.Api.Models
{
    public class OAuthToken
    {
        [Key]
        public string Provider { get; set; } = "Gmail";
        public string AccessToken { get; set; } = string.Empty;
        public string RefreshToken { get; set; } = string.Empty; // normally encrypted
        public DateTime ExpiresAt { get; set; }
    }
}

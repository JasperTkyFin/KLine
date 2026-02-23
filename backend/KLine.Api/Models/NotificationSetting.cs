using System.ComponentModel.DataAnnotations;

namespace KLine.Api.Models
{
    public class NotificationSetting
    {
        [Key]
        public string SettingKey { get; set; } = "Default";
        public bool Enabled { get; set; } = true;
        public string EventTypes { get; set; } = "BUY,SELL"; // Comma separated map
        public int CooldownMinutes { get; set; } = 30; // default cooldown
    }
}

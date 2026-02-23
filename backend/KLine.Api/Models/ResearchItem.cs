using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace KLine.Api.Models
{
    public class ResearchItem
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }
        
        public int EventId { get; set; }
        public string SourceType { get; set; } = string.Empty; // News, SNS
        public string Title { get; set; } = string.Empty;
        public string Text { get; set; } = string.Empty;
        public string Url { get; set; } = string.Empty;
        public DateTime PublishedAt { get; set; }
        public float RelevanceScore { get; set; }

        [ForeignKey("EventId")]
        public SignalEvent SignalEvent { get; set; } = null!;
    }
}

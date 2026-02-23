using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace KLine.Api.Models
{
    public class ResearchExplanation
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }
        
        public int EventId { get; set; }
        public string Model { get; set; } = string.Empty;
        public string Language { get; set; } = "en";
        public string SummaryJson { get; set; } = string.Empty;

        [ForeignKey("EventId")]
        public SignalEvent SignalEvent { get; set; } = null!;
    }
}

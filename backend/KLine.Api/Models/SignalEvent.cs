using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace KLine.Api.Models
{
    public class SignalEvent
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }
        public string ResolvedSymbol { get; set; } = string.Empty;
        public string EventType { get; set; } = string.Empty; // BUY, SELL, BREAKPOINT, CHECKPOINT
        public string Side { get; set; } = string.Empty; // Long, Short
        public DateTime Timestamp { get; set; }
        public decimal PriceReference { get; set; }
        public string ParamsHash { get; set; } = string.Empty;
        public string RuleId { get; set; } = string.Empty;
        public string Reason { get; set; } = string.Empty;

        // Navigation
        [ForeignKey("ResolvedSymbol")]
        public Symbol Symbol { get; set; } = null!;
    }
}

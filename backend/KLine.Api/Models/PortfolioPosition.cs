using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace KLine.Api.Models
{
    public class PortfolioPosition
    {
        [Key]
        public string ResolvedSymbol { get; set; } = string.Empty;
        
        public decimal CoreShares { get; set; }
        public decimal CurrentShares { get; set; }
        public decimal AvgCost { get; set; }
        public string Constraints { get; set; } = string.Empty; // JSON or string encoding rules

        // Navigation
        [ForeignKey("ResolvedSymbol")]
        public Symbol Symbol { get; set; } = null!;
    }
}

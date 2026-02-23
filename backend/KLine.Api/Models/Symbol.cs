using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace KLine.Api.Models
{
    public class Symbol
    {
        [Key]
        public string ResolvedSymbol { get; set; } = string.Empty;
        public string DisplayCode { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Exchange { get; set; } = string.Empty;
        public string AssetType { get; set; } = string.Empty; // Stock, ETF, MutualFund, Commodity
    }
}

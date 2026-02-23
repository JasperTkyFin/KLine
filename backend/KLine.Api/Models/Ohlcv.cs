namespace KLine.Api.Models
{
    public class Ohlcv
    {
        public DateTime Timestamp { get; set; }
        public decimal Open { get; set; }
        public decimal High { get; set; }
        public decimal Low { get; set; }
        public decimal Close { get; set; }
        public long? Volume { get; set; } // Nullable because some funds omit volume
    }
}

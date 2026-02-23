using KLine.Api.Models;

namespace KLine.Api.Services
{
    public interface ISignalGenerationService
    {
        List<SignalEvent> GenerateSignals(
            Symbol symbol,
            List<Ohlcv> marketData,
            List<IndicatorData> rsiData,
            List<IndicatorData> mfiData,
            PortfolioPosition? currentPosition);
    }

    public class SignalGenerationService : ISignalGenerationService
    {
        public List<SignalEvent> GenerateSignals(
            Symbol symbol,
            List<Ohlcv> marketData,
            List<IndicatorData> rsiData,
            List<IndicatorData> mfiData,
            PortfolioPosition? currentPosition)
        {
            var signals = new List<SignalEvent>();
            if (marketData == null || !marketData.Any()) return signals;

            decimal coreShares = currentPosition?.CoreShares ?? 0;
            decimal currentShares = currentPosition?.CurrentShares ?? 0;

            // Simplified rule for scaffolding
            // Buy when RSI < 30 and MFI is rising
            // Sell when RSI > 70
            
            // Align data by timestamp
            for (int i = 1; i < marketData.Count; i++)
            {
                var currentPrice = marketData[i].Close;
                var currentRsi = rsiData.FirstOrDefault(r => r.Timestamp == marketData[i].Timestamp)?.Value;
                
                var currentMfi = mfiData.FirstOrDefault(m => m.Timestamp == marketData[i].Timestamp)?.Value;
                var prevMfi = mfiData.FirstOrDefault(m => m.Timestamp == marketData[i - 1].Timestamp)?.Value;

                if (currentRsi.HasValue && currentRsi.Value < 30)
                {
                    bool mfiRising = !currentMfi.HasValue || (currentMfi > (prevMfi ?? 0));
                    if (mfiRising)
                    {
                        signals.Add(new SignalEvent
                        {
                            ResolvedSymbol = symbol.ResolvedSymbol,
                            EventType = "BUY",
                            Side = "Long",
                            Timestamp = marketData[i].Timestamp,
                            PriceReference = currentPrice,
                            Reason = "RSI Oversold + MFI Rising"
                        });
                        // Simulate portfolio update
                        currentShares += 10; // example fixed amount
                    }
                }
                else if (currentRsi.HasValue && currentRsi.Value > 70)
                {
                    // Always respect coreShares. Suggestions should never result in a balance below this threshold.
                    if (currentShares > coreShares)
                    {
                        signals.Add(new SignalEvent
                        {
                            ResolvedSymbol = symbol.ResolvedSymbol,
                            EventType = "SELL",
                            Side = "Short",
                            Timestamp = marketData[i].Timestamp,
                            PriceReference = currentPrice,
                            Reason = "RSI Overbought"
                        });
                        // Simulate portfolio update
                        currentShares -= 10; // example fixed amount
                        if (currentShares < coreShares) currentShares = coreShares; // Ensure core is kept
                    }
                }
            }

            return signals;
        }
    }
}

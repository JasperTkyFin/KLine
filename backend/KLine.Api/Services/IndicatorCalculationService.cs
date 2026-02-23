using KLine.Api.Models;

namespace KLine.Api.Services
{
    public interface IIndicatorCalculationService
    {
        List<IndicatorData> CalculateRsi(List<Ohlcv> data, int period = 14);
        List<IndicatorData> CalculateMfi(List<Ohlcv> data, int period = 14);
    }

    public class IndicatorData
    {
        public DateTime Timestamp { get; set; }
        public decimal? Value { get; set; }
    }

    public class IndicatorCalculationService : IIndicatorCalculationService
    {
        private readonly ILogger<IndicatorCalculationService> _logger;

        public IndicatorCalculationService(ILogger<IndicatorCalculationService> logger)
        {
            _logger = logger;
        }

        public List<IndicatorData> CalculateRsi(List<Ohlcv> data, int period = 14)
        {
            var result = new List<IndicatorData>();
            if (data.Count < period + 1) return result;

            decimal avgGain = 0;
            decimal avgLoss = 0;

            // Initialize first period
            for (int i = 1; i <= period; i++)
            {
                decimal change = data[i].Close - data[i - 1].Close;
                if (change > 0) avgGain += change;
                else avgLoss -= change;
            }

            avgGain /= period;
            avgLoss /= period;

            for (int i = period; i < data.Count; i++)
            {
                if (i > period)
                {
                    decimal change = data[i].Close - data[i - 1].Close;
                    decimal gain = change > 0 ? change : 0;
                    decimal loss = change < 0 ? -change : 0;

                    avgGain = ((avgGain * (period - 1)) + gain) / period;
                    avgLoss = ((avgLoss * (period - 1)) + loss) / period;
                }

                decimal rs = avgLoss == 0 ? 100 : avgGain / avgLoss;
                decimal rsi = avgLoss == 0 ? 100 : 100 - (100 / (1 + rs));

                result.Add(new IndicatorData { Timestamp = data[i].Timestamp, Value = rsi });
            }

            return result;
        }

        public List<IndicatorData> CalculateMfi(List<Ohlcv> data, int period = 14)
        {
            // MFI calculation requires Volume. If Volume is null or zero (common in Mutual Funds), skip MFI and log a warning; do not break the RSI calculation.
            var result = new List<IndicatorData>();

            bool hasValidVolume = data.Any(d => d.Volume.HasValue && d.Volume.Value > 0);
            if (!hasValidVolume)
            {
                _logger.LogWarning("Skipping MFI calculation due to missing or zero volume.");
                return result; // Empty result array
            }

            if (data.Count < period + 1) return result;

            var typicalPrices = data.Select(d => (d.High + d.Low + d.Close) / 3).ToList();
            var rawMoneyFlow = new List<decimal>();
            for (int i = 0; i < data.Count; i++)
            {
                rawMoneyFlow.Add(typicalPrices[i] * (data[i].Volume ?? 0));
            }

            for (int i = period; i < data.Count; i++)
            {
                decimal positiveFlow = 0;
                decimal negativeFlow = 0;

                for (int j = i - period + 1; j <= i; j++)
                {
                    if (typicalPrices[j] > typicalPrices[j - 1])
                        positiveFlow += rawMoneyFlow[j];
                    else if (typicalPrices[j] < typicalPrices[j - 1])
                        negativeFlow += rawMoneyFlow[j];
                }

                decimal mfi;
                if (negativeFlow == 0) mfi = 100;
                else
                {
                    decimal moneyFlowRatio = positiveFlow / negativeFlow;
                    mfi = 100 - (100 / (1 + moneyFlowRatio));
                }

                result.Add(new IndicatorData { Timestamp = data[i].Timestamp, Value = mfi });
            }

            return result;
        }
    }
}

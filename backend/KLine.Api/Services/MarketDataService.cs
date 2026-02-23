using System.Text.Json;
using System.Text.Json.Serialization;
using KLine.Api.Models;

namespace KLine.Api.Services
{
    public interface IMarketDataService
    {
        Task<List<Ohlcv>> GetHistoricalDataAsync(string symbol, string range = "1y", string interval = "1d");
    }

    public class MarketDataService : IMarketDataService
    {
        private readonly HttpClient _httpClient;
        private readonly ILogger<MarketDataService> _logger;

        public MarketDataService(HttpClient httpClient, ILogger<MarketDataService> logger)
        {
            _httpClient = httpClient;
            _logger = logger;
            _httpClient.DefaultRequestHeaders.Add("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)");
        }

        public async Task<List<Ohlcv>> GetHistoricalDataAsync(string symbol, string range = "1y", string interval = "1d")
        {
            var url = $"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?range={range}&interval={interval}";
            var response = await _httpClient.GetAsync(url);
            response.EnsureSuccessStatusCode();

            var json = await response.Content.ReadAsStringAsync();
            using var document = JsonDocument.Parse(json);
            
            var result = new List<Ohlcv>();
            var chart = document.RootElement.GetProperty("chart");
            var resultElement = chart.GetProperty("result")[0];

            if (!resultElement.TryGetProperty("timestamp", out var timestampElement))
            {
                _logger.LogWarning("No timestamp array found for symbol {Symbol}", symbol);
                return result;
            }

            var timestamps = timestampElement.EnumerateArray().Select(x => x.GetInt64()).ToArray();
            var quote = resultElement.GetProperty("indicators").GetProperty("quote")[0];

            var opens = quote.GetProperty("open").EnumerateArray().ToArray();
            var highs = quote.GetProperty("high").EnumerateArray().ToArray();
            var lows = quote.GetProperty("low").EnumerateArray().ToArray();
            var closes = quote.GetProperty("close").EnumerateArray().ToArray();
            
            bool hasVolumes = quote.TryGetProperty("volume", out var volumeElement);
            JsonElement[]? volumes = hasVolumes ? volumeElement.EnumerateArray().ToArray() : null;

            for (int i = 0; i < timestamps.Length; i++)
            {
                if (closes[i].ValueKind == JsonValueKind.Null) continue; // Skip incomplete data points

                result.Add(new Ohlcv
                {
                    Timestamp = DateTimeOffset.FromUnixTimeSeconds(timestamps[i]).UtcDateTime,
                    Open = opens[i].ValueKind != JsonValueKind.Null ? opens[i].GetDecimal() : 0,
                    High = highs[i].ValueKind != JsonValueKind.Null ? highs[i].GetDecimal() : 0,
                    Low = lows[i].ValueKind != JsonValueKind.Null ? lows[i].GetDecimal() : 0,
                    Close = closes[i].GetDecimal(),
                    Volume = hasVolumes && volumes![i].ValueKind != JsonValueKind.Null ? volumes[i].GetInt64() : null
                });
            }

            return result;
        }
    }
}

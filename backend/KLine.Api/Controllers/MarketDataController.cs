using Microsoft.AspNetCore.Mvc;
using KLine.Api.Services;
using KLine.Api.Models;

namespace KLine.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class MarketDataController : ControllerBase
    {
        private readonly IMarketDataService _marketDataService;
        private readonly IIndicatorCalculationService _indicatorService;
        private readonly ISignalGenerationService _signalService;

        public MarketDataController(IMarketDataService marketDataService, IIndicatorCalculationService indicatorService, ISignalGenerationService signalService)
        {
            _marketDataService = marketDataService;
            _indicatorService = indicatorService;
            _signalService = signalService;
        }

        [HttpGet("search")]
        public ActionResult Search([FromQuery] string query)
        {
            if (string.IsNullOrWhiteSpace(query))
                return BadRequest("Query cannot be empty.");

            string symbol = query.ToUpper();
            // Resolve Japanese numeric codes to .T
            if (System.Text.RegularExpressions.Regex.IsMatch(query, @"^\d{4}$"))
            {
                symbol = $"{query}.T";
            }
            
            return Ok(new { displayCode = query, resolvedSymbol = symbol });
        }

        [HttpGet("ohlcv")]
        public async Task<IActionResult> GetOhlcv([FromQuery] string symbol, [FromQuery] string range = "1y", [FromQuery] string interval = "1d")
        {
            if (string.IsNullOrWhiteSpace(symbol)) return BadRequest("Symbol is required.");

            try
            {
                var data = await _marketDataService.GetHistoricalDataAsync(symbol, range, interval);
                return Ok(data);
            }
            catch (HttpRequestException ex)
            {
                return BadRequest(new { error = "Failed to fetch data from Yahoo Finance", details = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Internal server error", details = ex.Message });
            }
        }

        [HttpGet("indicators")]
        public async Task<IActionResult> GetIndicators([FromQuery] string symbol, [FromQuery] string range = "1y", [FromQuery] string interval = "1d", [FromQuery] int rsiLength = 14, [FromQuery] int mfiLength = 14)
        {
            if (string.IsNullOrWhiteSpace(symbol)) return BadRequest("Symbol is required.");

            try
            {
                var data = await _marketDataService.GetHistoricalDataAsync(symbol, range, interval);
                if (data == null || data.Count == 0)
                    return NotFound(new { error = "No market data found for the given symbol and range." });

                var rsi = _indicatorService.CalculateRsi(data, rsiLength);
                var mfi = _indicatorService.CalculateMfi(data, mfiLength);
                
                return Ok(new { rsi, mfi });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Internal server error", details = ex.Message });
            }
        }

        [HttpGet("signals")]
        public async Task<IActionResult> GetSignals([FromQuery] string symbol, [FromQuery] string range = "1y", [FromQuery] string interval = "1d", [FromQuery] int rsiLength = 14, [FromQuery] int mfiLength = 14)
        {
            if (string.IsNullOrWhiteSpace(symbol)) return BadRequest("Symbol is required.");

            try
            {
                var data = await _marketDataService.GetHistoricalDataAsync(symbol, range, interval);
                if (data == null || data.Count == 0)
                    return NotFound(new { error = "No market data found for the given symbol and range." });

                var rsi = _indicatorService.CalculateRsi(data, rsiLength);
                var mfi = _indicatorService.CalculateMfi(data, mfiLength);
                
                var symbolObj = new Symbol { ResolvedSymbol = symbol, DisplayCode = symbol.Split('.')[0] };
                
                // Placeholder portfolio core values. Real logic would load this from DB.
                var portfolioPos = new PortfolioPosition { CoreShares = 100, CurrentShares = 100 };
                var signals = _signalService.GenerateSignals(symbolObj, data, rsi, mfi, portfolioPos);
                
                return Ok(signals);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Internal server error", details = ex.Message });
            }
        }
    }
}

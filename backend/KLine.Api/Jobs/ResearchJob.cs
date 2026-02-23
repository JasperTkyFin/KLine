using System.Text;
using System.Text.Json;
using KLine.Api.Data;
using KLine.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace KLine.Api.Jobs
{
    public interface IResearchJob
    {
        Task ProcessSignalEventAsync(int eventId);
    }

    public class ResearchJob : IResearchJob
    {
        private readonly AppDbContext _context;
        private readonly HttpClient _httpClient;
        private readonly ILogger<ResearchJob> _logger;

        public ResearchJob(AppDbContext context, HttpClient httpClient, ILogger<ResearchJob> logger)
        {
            _context = context;
            _httpClient = httpClient;
            _logger = logger;
        }

        public async Task ProcessSignalEventAsync(int eventId)
        {
            var evt = await _context.SignalEvents.Include(e => e.Symbol).FirstOrDefaultAsync(e => e.Id == eventId);
            if (evt == null) return;

            // 1. Fetch News (simulated)
            _logger.LogInformation("Fetching news for {Symbol}", evt.ResolvedSymbol);
            var researchItem = new ResearchItem
            {
                EventId = eventId,
                SourceType = "News",
                Title = $"Market reaction to {evt.ResolvedSymbol}",
                Text = $"Sample news text regarding {evt.ResolvedSymbol} movement.",
                Url = "https://example.com/news",
                PublishedAt = DateTime.UtcNow,
                RelevanceScore = 0.9f
            };
            
            _context.ResearchItems.Add(researchItem);
            await _context.SaveChangesAsync();

            // 2. Local Llama.cpp AI Explanation Call
            _logger.LogInformation("Calling Llama.cpp for summary of event {EventId}", eventId);
            string prompt = $"Summarize the implications of {evt.EventType} for {evt.ResolvedSymbol}.";

            var explanation = new ResearchExplanation
            {
                EventId = eventId,
                Model = "local-llama-cpp",
                Language = "en",
                SummaryJson = "{ \"summary\": \"Simulated AI summary of news.\" }"
            };

            try
            {
                // Unofficial llama.cpp completion endpoint
                var requestBody = new
                {
                    prompt = prompt,
                    n_predict = 128
                };

                var content = new StringContent(JsonSerializer.Serialize(requestBody), Encoding.UTF8, "application/json");
                // Assumes docker-compose setup where llama-cpp service is accessible
                var response = await _httpClient.PostAsync("http://llama-cpp:8080/completion", content);
                
                if (response.IsSuccessStatusCode)
                {
                    var result = await response.Content.ReadAsStringAsync();
                    explanation.SummaryJson = result;
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to call Llama.cpp server. Falling back to default summary.");
            }

            _context.ResearchExplanations.Add(explanation);
            await _context.SaveChangesAsync();

            // Next step: Trigger notification job
            // BackgroundJob.Enqueue<INotificationJob>(x => x.SendNotificationAsync(eventId));
        }
    }
}

using KLine.Api.Data;
using KLine.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace KLine.Api.Jobs
{
    public interface INotificationJob
    {
        Task SendNotificationAsync(int eventId);
    }

    public class NotificationJob : INotificationJob
    {
        private readonly AppDbContext _context;
        private readonly IEmailService _emailService;
        private readonly ILogger<NotificationJob> _logger;

        public NotificationJob(AppDbContext context, IEmailService emailService, ILogger<NotificationJob> logger)
        {
            _context = context;
            _emailService = emailService;
            _logger = logger;
        }

        public async Task SendNotificationAsync(int eventId)
        {
            var evt = await _context.SignalEvents
                .Include(e => e.Symbol)
                .FirstOrDefaultAsync(e => e.Id == eventId);

            if (evt == null) return;

            var settings = await _context.NotificationSettings.FirstOrDefaultAsync(s => s.SettingKey == "Default");
            if (settings == null || !settings.Enabled || !settings.EventTypes.Contains(evt.EventType))
            {
                _logger.LogInformation("Notification skipped due to settings.");
                return;
            }

            var research = await _context.ResearchItems.FirstOrDefaultAsync(r => r.EventId == eventId);
            var explanation = await _context.ResearchExplanations.FirstOrDefaultAsync(r => r.EventId == eventId);

            string subject = $"KLine Alert: {evt.Side} signal on {evt.ResolvedSymbol}";
            string body = $@"
                <h2>{evt.EventType} Signal Detected</h2>
                <p><strong>Symbol:</strong> {evt.Symbol.Name} ({evt.ResolvedSymbol})</p>
                <p><strong>Price:</strong> {evt.PriceReference}</p>
                <p><strong>Reason:</strong> {evt.Reason}</p>
                <hr/>
                <h3>AI Explanation</h3>
                <p>{explanation?.SummaryJson ?? "No explanation available."}</p>
            ";

            // Assume configured to address
            string toAddress = "user@example.com"; 
            await _emailService.SendEmailAsync(toAddress, subject, body);
        }
    }
}

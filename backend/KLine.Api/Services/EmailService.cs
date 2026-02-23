using System.Net;
using System.Net.Mail;

namespace KLine.Api.Services
{
    public interface IEmailService
    {
        Task SendEmailAsync(string to, string subject, string body);
    }

    public class EmailService : IEmailService
    {
        private readonly ILogger<EmailService> _logger;

        public EmailService(ILogger<EmailService> logger)
        {
            _logger = logger;
        }

        public async Task SendEmailAsync(string to, string subject, string body)
        {
            // Placeholder: Assume OAuth tokens are retrieved and used here.
            // For scaffolding, we log the email.
            _logger.LogInformation("Sending email to {To} with subject {Subject}", to, subject);

            try
            {
                /*
                using var client = new SmtpClient("smtp.gmail.com", 587)
                {
                    Credentials = new NetworkCredential("your-email@gmail.com", "YOUR_OAUTH2_TOKEN"),
                    EnableSsl = true
                };
                
                var mailMessage = new MailMessage
                {
                    From = new MailAddress("your-email@gmail.com"),
                    Subject = subject,
                    Body = body,
                    IsBodyHtml = true,
                };
                mailMessage.To.Add(to);

                await client.SendMailAsync(mailMessage);
                */
                await Task.CompletedTask;
                _logger.LogInformation("Email sent successfully.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send email.");
            }
        }
    }
}

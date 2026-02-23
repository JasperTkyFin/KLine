using Microsoft.EntityFrameworkCore;
using KLine.Api.Models;

namespace KLine.Api.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<Symbol> Symbols { get; set; }
        public DbSet<SignalEvent> SignalEvents { get; set; }
        public DbSet<PortfolioPosition> PortfolioPositions { get; set; }
        public DbSet<ResearchItem> ResearchItems { get; set; }
        public DbSet<ResearchExplanation> ResearchExplanations { get; set; }
        public DbSet<NotificationSetting> NotificationSettings { get; set; }
        public DbSet<OAuthToken> OAuthTokens { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);
        }
    }
}

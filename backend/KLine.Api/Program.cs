using Microsoft.EntityFrameworkCore;
using Hangfire;
using Hangfire.PostgreSql;
using KLine.Api.Data;

var builder = WebApplication.CreateBuilder(args);

// Configure CORS for Next.js frontend
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowNextJs",
        policy =>
        {
            policy.WithOrigins("http://localhost:3000", "http://192.168.1.22:3000")
                  .AllowAnyHeader()
                  .AllowAnyMethod();
        });
});

// Add services to the container.
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddHttpClient<KLine.Api.Services.IMarketDataService, KLine.Api.Services.MarketDataService>();
builder.Services.AddScoped<KLine.Api.Services.IIndicatorCalculationService, KLine.Api.Services.IndicatorCalculationService>();
builder.Services.AddScoped<KLine.Api.Services.ISignalGenerationService, KLine.Api.Services.SignalGenerationService>();
builder.Services.AddScoped<KLine.Api.Services.IOptimizationService, KLine.Api.Services.OptimizationService>();
builder.Services.AddHttpClient<KLine.Api.Jobs.IResearchJob, KLine.Api.Jobs.ResearchJob>();
builder.Services.AddScoped<KLine.Api.Services.IEmailService, KLine.Api.Services.EmailService>();
builder.Services.AddScoped<KLine.Api.Jobs.INotificationJob, KLine.Api.Jobs.NotificationJob>();

// Database Context
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(connectionString));

// Hangfire
builder.Services.AddHangfire(configuration => configuration
    .SetDataCompatibilityLevel(CompatibilityLevel.Version_180)
    .UseSimpleAssemblyNameTypeSerializer()
    .UseRecommendedSerializerSettings()
    .UsePostgreSqlStorage(c => c.UseNpgsqlConnection(connectionString)));

builder.Services.AddHangfireServer();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseCors("AllowNextJs");
app.UseAuthorization();
app.MapControllers();

app.UseHangfireDashboard();

app.Run();

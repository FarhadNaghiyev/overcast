using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Overcast.Business;
using Overcast.DAL;
using Overcast.DAL.Context;
using Overcast.DAL.Seed;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddDal(builder.Configuration);
builder.Services.AddBusiness();

// Frontend başqa origin-dən (Google Sites / React) çağıracağı üçün CORS
var origins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>();
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
{
    if (origins.Length == 0 || origins.Contains("*")) p.AllowAnyOrigin();
    else p.WithOrigins(origins);
    p.AllowAnyHeader().AllowAnyMethod();
}));

builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>("db", tags: new[] { "ready" });

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await db.Database.EnsureCreatedAsync();
    await DemoSeeder.SeedAsync(db);
}

app.UseSwagger();
app.UseSwaggerUI();
app.UseCors();
app.MapControllers();

// Spring Actuator ilə eyni probe yolları
app.MapHealthChecks("/actuator/health/liveness", new HealthCheckOptions { Predicate = _ => false });
app.MapHealthChecks("/actuator/health/readiness", new HealthCheckOptions { Predicate = r => r.Tags.Contains("ready") });
app.MapHealthChecks("/actuator/health");

app.Run();

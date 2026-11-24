# Overcast Backend (ASP.NET Core 8, n-tier)

Overcast.API       -> Controller-lər, Program.cs, CORS, Swagger, health check
Overcast.Business  -> Servislər, israf qaydaları, CSV parser, AI xülasə
Overcast.Core      -> Entity-lər, DTO-lar, interfeyslər
Overcast.DAL       -> DbContext, Repository-lər, demo seed

Asılılıq istiqaməti: API -> Business, DAL -> Core

## Açmaq
Visual Studio 2022: Overcast.sln -> F5 (startup project: Overcast.API)
CLI: dotnet run --project Overcast.API   ->  http://localhost:5xxx/swagger

## Bazа
Variant 1 (Postgres): docker compose up db
Variant 2 (Windows LocalDB, Docker-siz): Overcast.API/appsettings.json-da
  "Database": { "Provider": "sqlserver" },
  "ConnectionStrings": { "Default": "Server=(localdb)\\MSSQLLocalDB;Database=Overcast;Trusted_Connection=True;TrustServerCertificate=True" }
Cədvəllər ilk işə düşəndə avtomatik yaranır.

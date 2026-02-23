# See https://aka.ms/customizecontainer to learn how to customize your debug container and how Visual Studio uses this Dockerfile to build your images for faster debugging.

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ["KLine.Api.csproj", "."]
RUN dotnet restore "./KLine.Api.csproj"
COPY . .
WORKDIR "/src/."
RUN dotnet build "./KLine.Api.csproj" -c Release -o /app/build

FROM build AS publish
RUN dotnet publish "./KLine.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base
WORKDIR /app
EXPOSE 8080
EXPOSE 8081

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "KLine.Api.dll"]

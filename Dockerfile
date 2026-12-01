FROM node:22-alpine AS client
WORKDIR /src/client
COPY client/package.json client/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY client/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS server
WORKDIR /src
COPY server/ ./server/
RUN dotnet publish server/src/ScholarHub.Api/ScholarHub.Api.csproj --configuration Release --output /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=server /app/publish/ ./
COPY --from=client /src/client/dist/ ./wwwroot/
COPY .config/supabase-ca.crt ./supabase-ca.crt
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 10000
USER $APP_UID
CMD ["sh", "-c", "exec dotnet ScholarHub.Api.dll --urls http://0.0.0.0:${PORT:-10000}"]

FROM node:22-alpine AS frontend
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend
WORKDIR /src
COPY backend/ ./backend/
RUN dotnet publish backend/src/ScholarHub.Api/ScholarHub.Api.csproj --configuration Release --output /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=backend /app/publish/ ./
COPY --from=frontend /src/frontend/dist/ ./wwwroot/
COPY .config/supabase-ca.crt ./supabase-ca.crt
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 10000
USER $APP_UID
CMD ["sh", "-c", "exec dotnet ScholarHub.Api.dll --urls http://0.0.0.0:${PORT:-10000}"]

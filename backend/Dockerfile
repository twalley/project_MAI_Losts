FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY MyProject_Domain/MAI_Losts_Domain.csproj MyProject_Domain/
COPY MyProject_Infrastructure/MAI_Losts_Infrastructure.csproj MyProject_Infrastructure/
COPY MyProject_API/MAI_Losts_API.csproj MyProject_API/
RUN dotnet restore MyProject_API/MAI_Losts_API.csproj
COPY MyProject_Domain/ MyProject_Domain/
COPY MyProject_Infrastructure/ MyProject_Infrastructure/
COPY MyProject_API/ MyProject_API/
RUN test -f MyProject_API/wwwroot/index.html \
    && dotnet publish MyProject_API/MAI_Losts_API.csproj -c Release -o /app/publish --no-restore /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0-noble AS runtime
WORKDIR /app
ENV ASPNETCORE_HTTP_PORTS=8080 \
    ASPNETCORE_ENVIRONMENT=Production \
    Database__Provider=Sqlite \
    DataDirectory=/data \
    Mail__Delivery=Smtp
RUN mkdir /data && chown "$APP_UID" /data
COPY --from=build /app/publish .
USER $APP_UID
EXPOSE 8080
VOLUME ["/data"]
ENTRYPOINT ["dotnet", "MAI_Losts_API.dll"]

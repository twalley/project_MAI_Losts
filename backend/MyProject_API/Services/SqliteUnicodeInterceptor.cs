using System.Data.Common;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace MAI_Losts_API.Services;

// SQLite's built-in lower() handles ASCII only; SQL Server normally uses a case-insensitive collation.
public sealed class SqliteUnicodeInterceptor : DbConnectionInterceptor
{
    private static void Configure(DbConnection connection)
    {
        if (connection is SqliteConnection sqlite)
            sqlite.CreateFunction("lower", (string? value) => value?.ToLowerInvariant(), isDeterministic: true);
    }
    public override void ConnectionOpened(DbConnection connection, ConnectionEndEventData eventData) => Configure(connection);
    public override Task ConnectionOpenedAsync(DbConnection connection, ConnectionEndEventData eventData, CancellationToken cancellationToken = default)
    {
        Configure(connection);
        return Task.CompletedTask;
    }
}

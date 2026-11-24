IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261110121125_ChangeOfClasses'
)
BEGIN
    CREATE TABLE [Users] (
        [UserId] int NOT NULL IDENTITY,
        [UserName] nvarchar(20) NOT NULL,
        [Email] nvarchar(100) NOT NULL,
        [PasswordHash] nvarchar(256) NOT NULL,
        [Role] nvarchar(20) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_Users] PRIMARY KEY ([UserId])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261110121125_ChangeOfClasses'
)
BEGIN
    CREATE TABLE [Posts] (
        [PostId] int NOT NULL IDENTITY,
        [PostedUserId] int NOT NULL,
        [Type] nvarchar(20) NOT NULL,
        [Title] nvarchar(100) NOT NULL,
        [PostContent] nvarchar(500) NOT NULL,
        [Category] nvarchar(20) NOT NULL,
        [Location] nvarchar(200) NOT NULL,
        [LostOrFoundAt] datetime2 NOT NULL,
        [ImageUrl] nvarchar(500) NULL,
        [StorageLocation] nvarchar(200) NULL,
        [Status] nvarchar(20) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_Posts] PRIMARY KEY ([PostId]),
        CONSTRAINT [FK_Posts_Users_PostedUserId] FOREIGN KEY ([PostedUserId]) REFERENCES [Users] ([UserId]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261110121125_ChangeOfClasses'
)
BEGIN
    CREATE INDEX [IX_Posts_PostedUserId] ON [Posts] ([PostedUserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261110121125_ChangeOfClasses'
)
BEGIN
    CREATE INDEX [IX_Posts_Type_Status] ON [Posts] ([Type], [Status]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261110121125_ChangeOfClasses'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Users_Email] ON [Users] ([Email]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261110121125_ChangeOfClasses'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Users_UserName] ON [Users] ([UserName]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261110121125_ChangeOfClasses'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261110121125_ChangeOfClasses', N'10.0.12');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261112063020_DBContext'
)
BEGIN
    DROP INDEX [IX_Users_UserName] ON [Users];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261112063020_DBContext'
)
BEGIN
    CREATE INDEX [IX_Users_UserName] ON [Users] ([UserName]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261112063020_DBContext'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261112063020_DBContext', N'10.0.12');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    ALTER TABLE [Users] ADD [AcceptedTermsAt] datetime2 NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    ALTER TABLE [Users] ADD [AcceptedTermsVersion] nvarchar(64) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    ALTER TABLE [Users] ADD [EmailVerified] bit NOT NULL DEFAULT CAST(0 AS bit);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    ALTER TABLE [Posts] ADD [HiddenReason] nvarchar(500) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    ALTER TABLE [Posts] ADD [IsDeleted] bit NOT NULL DEFAULT CAST(0 AS bit);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    ALTER TABLE [Posts] ADD [IsHidden] bit NOT NULL DEFAULT CAST(0 AS bit);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    ALTER TABLE [Posts] ADD [Phone] nvarchar(20) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    ALTER TABLE [Posts] ADD [Telegram] nvarchar(32) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE TABLE [AuditEntries] (
        [Id] bigint NOT NULL IDENTITY,
        [ActorId] int NULL,
        [Actor] nvarchar(100) NOT NULL,
        [Action] nvarchar(100) NOT NULL,
        [Target] nvarchar(300) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_AuditEntries] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE TABLE [AuthSessions] (
        [TokenHash] nvarchar(64) NOT NULL,
        [UserId] int NOT NULL,
        [ExpiresAt] datetime2 NOT NULL,
        CONSTRAINT [PK_AuthSessions] PRIMARY KEY ([TokenHash]),
        CONSTRAINT [FK_AuthSessions_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([UserId]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE TABLE [Conversations] (
        [Id] int NOT NULL IDENTITY,
        [PostId] int NOT NULL,
        [StarterId] int NOT NULL,
        [OwnerId] int NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_Conversations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Conversations_Posts_PostId] FOREIGN KEY ([PostId]) REFERENCES [Posts] ([PostId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Conversations_Users_OwnerId] FOREIGN KEY ([OwnerId]) REFERENCES [Users] ([UserId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Conversations_Users_StarterId] FOREIGN KEY ([StarterId]) REFERENCES [Users] ([UserId]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE TABLE [Favorites] (
        [UserId] int NOT NULL,
        [PostId] int NOT NULL,
        CONSTRAINT [PK_Favorites] PRIMARY KEY ([UserId], [PostId]),
        CONSTRAINT [FK_Favorites_Posts_PostId] FOREIGN KEY ([PostId]) REFERENCES [Posts] ([PostId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Favorites_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([UserId]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE TABLE [LoginChallenges] (
        [Id] nvarchar(32) NOT NULL,
        [Email] nvarchar(100) NOT NULL,
        [UserName] nvarchar(20) NOT NULL,
        [Purpose] nvarchar(20) NOT NULL,
        [CodeHash] nvarchar(64) NOT NULL,
        [RequestedFrom] nvarchar(100) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [ExpiresAt] datetime2 NOT NULL,
        [Attempts] int NOT NULL,
        [VerifiedAt] datetime2 NULL,
        [TicketHash] nvarchar(64) NULL,
        [TicketExpiresAt] datetime2 NULL,
        [ConsumedAt] datetime2 NULL,
        CONSTRAINT [PK_LoginChallenges] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE TABLE [PostPhotos] (
        [Id] nvarchar(32) NOT NULL,
        [PostId] int NOT NULL,
        [FileName] nvarchar(80) NOT NULL,
        [Position] int NOT NULL,
        CONSTRAINT [PK_PostPhotos] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_PostPhotos_Posts_PostId] FOREIGN KEY ([PostId]) REFERENCES [Posts] ([PostId]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE TABLE [Reports] (
        [Id] int NOT NULL IDENTITY,
        [PostId] int NOT NULL,
        [AuthorId] int NOT NULL,
        [Reason] nvarchar(100) NOT NULL,
        [Details] nvarchar(1000) NOT NULL,
        [Status] nvarchar(20) NOT NULL,
        [ModeratorNote] nvarchar(500) NOT NULL,
        [ModeratorId] int NULL,
        [CreatedAt] datetime2 NOT NULL,
        [ResolvedAt] datetime2 NULL,
        CONSTRAINT [PK_Reports] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Reports_Posts_PostId] FOREIGN KEY ([PostId]) REFERENCES [Posts] ([PostId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Reports_Users_AuthorId] FOREIGN KEY ([AuthorId]) REFERENCES [Users] ([UserId]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE TABLE [SavedSearches] (
        [Id] int NOT NULL IDENTITY,
        [UserId] int NOT NULL,
        [Title] nvarchar(100) NOT NULL,
        [FiltersJson] nvarchar(2000) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_SavedSearches] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_SavedSearches_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([UserId]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE TABLE [TermsAcceptances] (
        [Id] bigint NOT NULL IDENTITY,
        [UserId] int NOT NULL,
        [Version] nvarchar(64) NOT NULL,
        [AcceptedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_TermsAcceptances] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_TermsAcceptances_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([UserId]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE TABLE [ChatMessages] (
        [Id] int NOT NULL IDENTITY,
        [ConversationId] int NOT NULL,
        [SenderId] int NOT NULL,
        [Text] nvarchar(2000) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_ChatMessages] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ChatMessages_Conversations_ConversationId] FOREIGN KEY ([ConversationId]) REFERENCES [Conversations] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_ChatMessages_Users_SenderId] FOREIGN KEY ([SenderId]) REFERENCES [Users] ([UserId]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE INDEX [IX_AuthSessions_UserId] ON [AuthSessions] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE INDEX [IX_ChatMessages_ConversationId_Id] ON [ChatMessages] ([ConversationId], [Id]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE INDEX [IX_ChatMessages_SenderId] ON [ChatMessages] ([SenderId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE INDEX [IX_Conversations_OwnerId] ON [Conversations] ([OwnerId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Conversations_PostId_StarterId] ON [Conversations] ([PostId], [StarterId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE INDEX [IX_Conversations_StarterId] ON [Conversations] ([StarterId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE INDEX [IX_Favorites_PostId] ON [Favorites] ([PostId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE INDEX [IX_LoginChallenges_Email_CreatedAt] ON [LoginChallenges] ([Email], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE INDEX [IX_PostPhotos_PostId_Position] ON [PostPhotos] ([PostId], [Position]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE INDEX [IX_Reports_AuthorId] ON [Reports] ([AuthorId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE INDEX [IX_Reports_PostId_AuthorId_Status] ON [Reports] ([PostId], [AuthorId], [Status]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE INDEX [IX_SavedSearches_UserId] ON [SavedSearches] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    CREATE INDEX [IX_TermsAcceptances_UserId] ON [TermsAcceptances] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261121180856_FullApplication'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261121180856_FullApplication', N'10.0.12');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261123113118_Microfixes'
)
BEGIN
    DECLARE @var nvarchar(max);
    SELECT @var = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[Posts]') AND [c].[name] = N'PostContent');
    IF @var IS NOT NULL EXEC(N'ALTER TABLE [Posts] DROP CONSTRAINT ' + @var + ';');
    ALTER TABLE [Posts] ALTER COLUMN [PostContent] nvarchar(2000) NOT NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261123113118_Microfixes'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261123113118_Microfixes', N'10.0.12');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261124062410_NormalizeAccessories'
)
BEGIN
    UPDATE Posts SET Category = 'Accessories' WHERE Category = 'Bags'
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261124062410_NormalizeAccessories'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261124062410_NormalizeAccessories', N'10.0.12');
END;

COMMIT;
GO


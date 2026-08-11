BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[Food] (
    [id] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(1000) NOT NULL,
    [source] NVARCHAR(1000) NOT NULL,
    [externalId] NVARCHAR(1000),
    [servingSizeGrams] FLOAT(53),
    [caloriesPerServing] FLOAT(53) NOT NULL,
    [proteinGrams] FLOAT(53) NOT NULL,
    [carbsGrams] FLOAT(53) NOT NULL,
    [fatGrams] FLOAT(53) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Food_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Food_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[LogEntry] (
    [id] NVARCHAR(1000) NOT NULL,
    [foodId] NVARCHAR(1000) NOT NULL,
    [loggedAt] DATETIME2 NOT NULL CONSTRAINT [LogEntry_loggedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [servings] FLOAT(53) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [LogEntry_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [LogEntry_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[DailyGoal] (
    [id] NVARCHAR(1000) NOT NULL,
    [calories] FLOAT(53) NOT NULL,
    [proteinGrams] FLOAT(53) NOT NULL,
    [carbsGrams] FLOAT(53) NOT NULL,
    [fatGrams] FLOAT(53) NOT NULL,
    CONSTRAINT [DailyGoal_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- AddForeignKey
ALTER TABLE [dbo].[LogEntry] ADD CONSTRAINT [LogEntry_foodId_fkey] FOREIGN KEY ([foodId]) REFERENCES [dbo].[Food]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH

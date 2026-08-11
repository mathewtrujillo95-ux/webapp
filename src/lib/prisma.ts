import { PrismaMssql } from "@prisma/adapter-mssql";
import { PrismaClient } from "@/generated/prisma/client";

function parseSqlServerUrl(url: string) {
  const [hostPort, ...params] = url.replace(/^sqlserver:\/\//, "").split(";");
  const [server, port] = hostPort.split(":");
  const options: Record<string, string> = {};
  for (const param of params) {
    const [key, value] = param.split("=");
    if (key) options[key.toLowerCase()] = value ?? "";
  }

  return {
    server,
    port: port ? Number(port) : 1433,
    database: options.database,
    user: options.user,
    password: options.password,
    options: {
      encrypt: options.encrypt !== "false",
      trustServerCertificate: options.trustservercertificate === "true",
    },
  };
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const adapter = new PrismaMssql(parseSqlServerUrl(process.env.DATABASE_URL!));

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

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

function createClient() {
  const adapter = new PrismaMssql(parseSqlServerUrl(process.env.DATABASE_URL!));
  const client = new PrismaClient({ adapter });
  globalForPrisma.prisma = client;
  return client;
}

// Lazy: DATABASE_URL isn't available when Next.js statically evaluates route
// modules at build time, only at request time, so defer client creation.
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = globalForPrisma.prisma ?? createClient();
    return Reflect.get(client, prop, receiver);
  },
});

import { PrismaClient } from '@prisma/client'
import path from 'path'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Resolve SQLite database path relative to project root
// This ensures the database file is found correctly on both dev and production (Hostinger)
function getDatabaseUrl(): string {
  const envUrl = process.env.DATABASE_URL
  if (!envUrl) return envUrl

  // If it's already an absolute path (starts with file:/), use as-is
  if (envUrl.startsWith('file:/') && !envUrl.startsWith('file:./')) {
    return envUrl
  }

  // If it's a relative path (file:./), resolve it relative to project root
  if (envUrl.startsWith('file:./')) {
    const relativePath = envUrl.replace('file:', '')
    const absolutePath = path.resolve(process.cwd(), relativePath)
    return `file:${absolutePath}`
  }

  return envUrl
}

// Set the resolved DATABASE_URL before Prisma reads it
const resolvedUrl = getDatabaseUrl()
if (resolvedUrl && resolvedUrl !== process.env.DATABASE_URL) {
  process.env.DATABASE_URL = resolvedUrl
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db

import { createDb } from "../db"
import postgres from "postgres"

const TEST_DB_URL = "postgres://root:@localhost:5432"
const TEST_DB_NAME = "honoapi_test"

async function setupTestDb() {
  console.log("Setting up test database...")

  // Connect to default postgres database to create test database
  const adminClient = postgres(TEST_DB_URL)

  try {
    // Create database if not exists
    await adminClient`CREATE DATABASE ${adminClient(TEST_DB_NAME)}`
    console.log(`Database "${TEST_DB_NAME}" created (or already exists)`)
  } catch (error: any) {
    if (error.code === "42P04") {
      console.log(`Database "${TEST_DB_NAME}" already exists`)
    } else {
      throw error
    }
  } finally {
    await adminClient.end()
  }

  // Push schema to test database
  console.log("Pushing schema to test database...")
  const { execSync } = await import("child_process")
  execSync("bun db:push", {
    env: { ...process.env, DATABASE_URL: `${TEST_DB_URL}/${TEST_DB_NAME}` },
    stdio: "inherit",
  })

  console.log("Test database setup complete!")
}

setupTestDb().catch(console.error)

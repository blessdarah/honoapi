import postgres from "postgres"

const TEST_DB_NAME = "honoapi_test"

function adminUrl(base: string): string {
  const url = new URL(base)
  url.pathname = "/postgres"
  return url.toString()
}

function testDbUrl(base: string): string {
  const url = new URL(base)
  url.pathname = `/${TEST_DB_NAME}`
  return url.toString()
}

async function setupTestDb() {
  const baseUrl = Bun.env.DATABASE_URL || "postgres://postgres:testuser@localhost:5432/honoapi"
  console.log("Setting up test database...")

  // Connect to the `postgres` maintenance database to create the test database
  const adminClient = postgres(adminUrl(baseUrl), { max: 1 })

  try {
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
    env: { ...process.env, DATABASE_URL: testDbUrl(baseUrl) },
    stdio: "inherit",
  })

  console.log("Test database setup complete!")
}

setupTestDb().catch(console.error)

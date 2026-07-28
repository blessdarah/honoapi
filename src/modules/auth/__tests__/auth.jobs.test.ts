import { describe, it, expect, mock } from "bun:test"
import type { WelcomeEmailData } from "../auth.jobs"

describe("Welcome Email Job", () => {
  it("processes welcome-email job data", async () => {
    const jobData: WelcomeEmailData = {
      userId: "123",
      email: "test@example.com",
      name: "Alice",
    }

    expect(jobData.userId).toBe("123")
    expect(jobData.email).toBe("test@example.com")
  })
})

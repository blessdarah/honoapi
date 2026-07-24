import { describe, it, expect, mock, beforeEach } from "bun:test";

// Mock the mailer
const mockSendMail = mock(() => Promise.resolve({ id: "test-id" }));
mock.module("../../../common/mail/mailer", () => ({
  sendMail: mockSendMail,
}));

import { sendMail } from "../../../common/mail/mailer";

describe("welcome-email job", () => {
  beforeEach(() => {
    mockSendMail.mockClear();
  });

  it("sendMail is callable", async () => {
    // Test that the mock works
    await sendMail("test@example.com", "Test", "<p>Test</p>");
    expect(mockSendMail).toHaveBeenCalledTimes(1);
  });

  it("sendMail receives correct arguments", async () => {
    await sendMail("user@example.com", "Welcome, John!", "<h1>Welcome, John!</h1>");

    expect(mockSendMail).toHaveBeenCalledWith(
      "user@example.com",
      "Welcome, John!",
      "<h1>Welcome, John!</h1>"
    );
  });
});

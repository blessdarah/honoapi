import type { Context } from "hono";

export function extractDeviceInfo(c: Context) {
    const userAgent = c.req.header("user-agent") ?? undefined;
    const ip =
        c.req.header("x-forwarded-for") ||
        c.req.header("x-real-ip") ||
        undefined;
    const deviceName = userAgent ? userAgent.split(" ")[0] : undefined;

    return { deviceName, ipAddress: ip, userAgent, location: undefined };
}

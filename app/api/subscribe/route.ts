import { NextResponse } from "next/server";
import { getSubscribersStore } from "@/lib/subscribers-store";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = body?.email;

    // Validate
    if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }

    // Normalize
    const normalized = email.toLowerCase().trim();

    const store = getSubscribersStore();
    if (!store) {
      // Never pretend to save in production: a missing setting must show up as an error.
      if (process.env.NODE_ENV === "production") {
        console.error(
          "POST /api/subscribe: no Redis configured (set meshop_REDIS_URL, REDIS_URL or KV_REST_API_URL + KV_REST_API_TOKEN). Signup dropped:",
          normalized
        );
        return NextResponse.json({ error: "Signups are temporarily unavailable" }, { status: 503 });
      }
      console.warn("No Redis configured, simulated subscription for local development:", normalized);
      return NextResponse.json({ success: true, simulated: true });
    }

    // Add to Redis SET (duplicates silently ignored)
    await store.add(normalized);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("POST /api/subscribe error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

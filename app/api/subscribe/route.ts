import { NextResponse } from "next/server";

/**
 * Saves a signup by sending it to a Google Sheet through a small Apps Script
 * web app (scripts/google-sheet-signups.gs). Vercel's servers can't keep files,
 * so the sheet is where the emails live.
 */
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

    const sheetUrl = process.env.SIGNUP_SHEET_URL;
    const secret = process.env.SIGNUP_SHEET_SECRET;
    if (!sheetUrl || !secret) {
      // Never pretend to save in production: a missing setting must show up as an error.
      if (process.env.NODE_ENV === "production") {
        console.error(
          "POST /api/subscribe: SIGNUP_SHEET_URL or SIGNUP_SHEET_SECRET is not set. Signup dropped:",
          normalized
        );
        return NextResponse.json({ error: "Signups are temporarily unavailable" }, { status: 503 });
      }
      console.warn("Google Sheet not configured, simulated subscription for local development:", normalized);
      return NextResponse.json({ success: true, simulated: true });
    }

    const res = await fetch(sheetUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: normalized, secret }),
      signal: AbortSignal.timeout(10_000),
    });
    // Apps Script answers 200 even when the script refuses, so check its own reply.
    const result = await res.json().catch(() => null);
    if (!res.ok || result?.ok !== true) {
      console.error("POST /api/subscribe: Google Sheet refused the signup:", res.status, result);
      return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("POST /api/subscribe error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

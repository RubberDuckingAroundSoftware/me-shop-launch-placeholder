import { NextResponse } from "next/server";
import { getSubscribersStore } from "@/lib/subscribers-store";

export async function GET(request: Request) {
  const secret = request.headers.get("x-admin-secret");
  if (!process.env.ADMIN_SECRET || secret !== process.env.ADMIN_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const store = getSubscribersStore();
  if (!store) {
    return NextResponse.json(
      {
        count: 0,
        subscribers: [],
        error: "No Redis configured (set meshop_REDIS_URL, REDIS_URL or KV_REST_API_URL + KV_REST_API_TOKEN)",
      },
      { status: 503 }
    );
  }

  try {
    const subscribers = await store.list();
    return NextResponse.json({ count: subscribers.length, backend: store.kind, subscribers });
  } catch (error) {
    console.error("GET /api/subscribers error:", error);
    return NextResponse.json({ error: "Failed to retrieve subscribers" }, { status: 500 });
  }
}

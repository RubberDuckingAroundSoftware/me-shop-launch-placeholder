import { createClient as createKVClient } from "@vercel/kv";
import { createClient as createRedisClient } from "redis";

const SUBSCRIBERS_KEY = "meshop:subscribers";

export interface SubscribersStore {
  /** Which backend is in use, for logs and diagnostics. */
  kind: "rest" | "tcp";
  add(email: string): Promise<void>;
  list(): Promise<string[]>;
}

/**
 * Picks a storage backend from the environment:
 *
 * 1. Upstash REST credentials (KV_REST_API_URL + KV_REST_API_TOKEN, or
 *    UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN): talks HTTPS.
 * 2. A redis:// or rediss:// URL (meshop_REDIS_URL, REDIS_URL or KV_URL):
 *    talks the Redis protocol over TCP. This works with any Redis provider,
 *    including Upstash and Redis Cloud.
 *
 * Returns null when neither is set.
 */
export function getSubscribersStore(): SubscribersStore | null {
  const restUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const restToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (restUrl && restToken) {
    const kv = createKVClient({ url: restUrl, token: restToken });
    return {
      kind: "rest",
      add: async (email) => {
        await kv.sadd(SUBSCRIBERS_KEY, email);
      },
      list: () => kv.smembers(SUBSCRIBERS_KEY),
    };
  }

  const redisUrl = process.env.meshop_REDIS_URL || process.env.REDIS_URL || process.env.KV_URL;
  if (redisUrl && /^rediss?:\/\//.test(redisUrl)) {
    return {
      kind: "tcp",
      add: async (email) => {
        const client = await getTcpClient(redisUrl);
        await client.sAdd(SUBSCRIBERS_KEY, email);
      },
      list: async () => {
        const client = await getTcpClient(redisUrl);
        return client.sMembers(SUBSCRIBERS_KEY);
      },
    };
  }

  return null;
}

// Reuse one connection across requests served by the same server instance.
type TcpClient = ReturnType<typeof createRedisClient>;
let tcpClient: Promise<TcpClient> | null = null;

function getTcpClient(url: string): Promise<TcpClient> {
  if (!tcpClient) {
    const client = createRedisClient({
      url,
      socket: {
        connectTimeout: 5000,
        // Give up after a few attempts so a request fails fast instead of hanging.
        reconnectStrategy: (retries) =>
          retries >= 3 ? new Error("Redis unreachable") : Math.min(200 * (retries + 1), 1000),
      },
    });
    client.on("error", (err) => console.error("Redis client error:", err));
    client.on("end", () => {
      tcpClient = null; // connection closed for good: reconnect on the next request
    });
    tcpClient = client.connect().catch((err) => {
      tcpClient = null; // let the next request try again
      throw err;
    });
  }
  return tcpClient;
}

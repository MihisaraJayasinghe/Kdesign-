import dns from "dns";
import net from "net";
import { Db, MongoClient, MongoClientOptions } from "mongodb";

const DB_NAME = process.env.MONGODB_DB_NAME || "kcrafts";
const PUBLIC_DNS_SERVERS = ["8.8.8.8", "1.1.1.1"];

declare global {
  // eslint-disable-next-line no-var
  var _kcraftsMongoClientPromise: Promise<MongoClient> | undefined;
}

export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim());
}

/**
 * Custom TCP socket lookup using Google/Cloudflare public DNS so shard
 * hostnames resolve even when the local Windows/ISP DNS resolver fails.
 */
const publicDnsLookup: NonNullable<MongoClientOptions["lookup"]> = (
  hostname,
  options,
  callback
) => {
  if (typeof options === "function") {
    callback = options;
    options = {};
  }

  if (net.isIP(hostname) || hostname === "localhost") {
    return dns.lookup(hostname, options, callback);
  }

  const resolver = new dns.Resolver();
  try {
    resolver.setServers(PUBLIC_DNS_SERVERS);
  } catch {
    return dns.lookup(hostname, options, callback);
  }

  resolver.resolve4(hostname, (err, addresses) => {
    if (err || !addresses || addresses.length === 0) {
      return dns.lookup(hostname, options, callback);
    }
    if (options && typeof options === "object" && options.all) {
      return callback(
        null,
        addresses.map((address) => ({ address, family: 4 }))
      );
    }
    return callback(null, addresses[0], 4);
  });
};

/**
 * Resolves a `mongodb+srv://` URI into a standard `mongodb://` seedlist URI
 * using an isolated public DNS Resolver (used locally when not on Vercel).
 */
async function resolveSrvUriWithPublicDns(srvUri: string): Promise<string> {
  const url = new URL(srvUri);
  const resolver = new dns.promises.Resolver();
  resolver.setServers(PUBLIC_DNS_SERVERS);

  const srvRecords = await resolver.resolveSrv(`_mongodb._tcp.${url.hostname}`);
  if (!srvRecords.length) {
    throw new Error(`No SRV records found for ${url.hostname}`);
  }

  const txtRecords = await resolver.resolveTxt(url.hostname).catch(() => []);
  const hosts = srvRecords.map((rec) => `${rec.name}:${rec.port}`).join(",");

  const params = new URLSearchParams(url.searchParams);
  for (const chunks of txtRecords) {
    const txt = chunks.join("");
    for (const [key, value] of new URLSearchParams(txt)) {
      if (!params.has(key)) {
        params.set(key, value);
      }
    }
  }
  if (!params.has("tls") && !params.has("ssl")) {
    params.set("tls", "true");
  }

  const auth = url.username
    ? `${url.username}${url.password ? `:${url.password}` : ""}@`
    : "";
  const dbPath = url.pathname && url.pathname !== "/" ? url.pathname : "/";

  return `mongodb://${auth}${hosts}${dbPath}?${params.toString()}`;
}

async function createMongoClient(): Promise<MongoClient> {
  const rawUri = process.env.MONGODB_URI?.trim();
  if (!rawUri) {
    throw new Error("MONGODB_URI is not configured.");
  }

  // On Vercel, native DNS works out of the box; locally on Windows, use public DNS if SRV
  if (!process.env.VERCEL && rawUri.startsWith("mongodb+srv://")) {
    const standardUri = await resolveSrvUriWithPublicDns(rawUri);
    const client = new MongoClient(standardUri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
      lookup: publicDnsLookup,
    });
    return client.connect();
  }

  const client = new MongoClient(rawUri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
  });
  return client.connect();
}

export async function getMongoClient(): Promise<MongoClient> {
  if (!globalThis._kcraftsMongoClientPromise) {
    globalThis._kcraftsMongoClientPromise = createMongoClient().catch((err) => {
      // Reset cached promise so subsequent requests can retry cleanly
      globalThis._kcraftsMongoClientPromise = undefined;
      throw err;
    });
  }

  return globalThis._kcraftsMongoClientPromise;
}

export async function getDatabase(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(DB_NAME);
}

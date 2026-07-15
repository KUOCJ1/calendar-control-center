import dns from "node:dns/promises";
import http from "node:http";
import https from "node:https";

const domain = process.env.DOMAIN || "calendar.rongrise.com";
const expectedIp = process.env.EXPECTED_IP || "";
const baseUrl = process.env.BASE_URL || `https://${domain}`;
const adminUser = process.env.ADMIN_USER || "";
const adminPassword = process.env.ADMIN_PASSWORD || "";
const loopbackHosts = new Set(["localhost", "127.0.0.1", "::1"]);

function requestJson(path, auth) {
  const url = new URL(path, baseUrl);
  const headers = {};
  if (auth) headers.Authorization = `Basic ${Buffer.from(auth).toString("base64")}`;
  const client = url.protocol === "http:" ? http : https;

  return new Promise((resolve, reject) => {
    const req = client.request(url, { method: "GET", headers, timeout: 10000 }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        body += chunk;
      });
      res.on("end", () => {
        let json = null;
        try {
          json = body ? JSON.parse(body) : null;
        } catch {
          // Keep raw body in the error path.
        }
        resolve({ statusCode: res.statusCode || 0, body, json });
      });
    });

    req.on("timeout", () => {
      req.destroy(new Error(`Request timed out: ${url.toString()}`));
    });
    req.on("error", reject);
    req.end();
  });
}

const errors = [];

try {
  if (loopbackHosts.has(domain) && !expectedIp) {
    console.log(`Skipping DNS A record check for local domain: ${domain}`);
  } else {
    const addresses = await dns.resolve4(domain);
    console.log(`${domain} A records: ${addresses.join(", ")}`);
    if (expectedIp && !addresses.includes(expectedIp)) {
      errors.push(`${domain} does not resolve to EXPECTED_IP=${expectedIp}`);
    }
  }
} catch (error) {
  errors.push(`DNS lookup failed for ${domain}: ${error.message}`);
}

try {
  const health = await requestJson("/api/health");
  console.log(`/api/health status: ${health.statusCode}`);
  if (health.statusCode !== 200 || health.json?.ok !== true) {
    errors.push(`/api/health did not return 200 with ok=true`);
  }
} catch (error) {
  errors.push(`Health check failed: ${error.message}`);
}

if (adminUser && adminPassword) {
  try {
    const readiness = await requestJson("/api/readiness", `${adminUser}:${adminPassword}`);
    console.log(`/api/readiness status: ${readiness.statusCode}`);
    if (readiness.statusCode !== 200 || readiness.json?.ok !== true) {
      errors.push(`/api/readiness did not return 200 with ok=true`);
    } else {
      const summary = readiness.json.readiness;
      console.log(`Readiness: ${summary.ready}/${summary.total}`);
      if (!summary.complete) errors.push("Readiness is not complete");
    }
  } catch (error) {
    errors.push(`Readiness check failed: ${error.message}`);
  }

  try {
    const syncRuns = await requestJson("/api/sync/runs", `${adminUser}:${adminPassword}`);
    console.log(`/api/sync/runs status: ${syncRuns.statusCode}`);
    if (syncRuns.statusCode !== 200 || syncRuns.json?.ok !== true || !Array.isArray(syncRuns.json?.syncRuns)) {
      errors.push(`/api/sync/runs did not return 200 with ok=true and syncRuns array`);
    } else {
      console.log(`Sync runs available: ${syncRuns.json.syncRuns.length}`);
    }
  } catch (error) {
    errors.push(`Sync runs check failed: ${error.message}`);
  }
} else {
  console.log("ADMIN_USER and ADMIN_PASSWORD are empty; skipping authenticated checks.");
}

if (errors.length > 0) {
  console.error("Production check failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Production check passed.");

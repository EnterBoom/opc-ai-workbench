const url = process.argv[2] || "http://127.0.0.1:3002/api/health";
const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
const result = await response.json();
if (!response.ok || result.status !== "ok") throw new Error(`OPC health check failed: ${response.status}`);
console.log(`${result.service}: ${result.status}`);

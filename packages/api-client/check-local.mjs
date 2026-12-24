import { checkStatus } from "@river-edge/api-client";

const result = await checkStatus({ origin: "http://127.0.0.1:8082", fetch, timeoutMs: 5000 });
if (result.ok) {
  console.log("Verified status", result.data.service, result.data.apiVersion, result.data.timestamp, result.data.requestId);
} else {
  console.error("Status check failed", result.error.kind);
  process.exitCode = 1;
}

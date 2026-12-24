# HTTP status and error contracts

## Diagnostic

`GET /api/v1/status` is a credential-free application diagnostic. A successful request returns HTTP 200, application/json, Cache-Control no-store and X-Request-Id. The body has exactly four fields. Example with illustrative identifiers:

```json
{
  "service": "river-edge-api",
  "apiVersion": "v1",
  "timestamp": "2026-12-24T13:28:07.228464500Z",
  "requestId": "84c3fa80-9686-4cdc-8c42-3866024904a2"
}
```

The timestamp is a UTC Instant. The endpoint does no database query. It confirms routing and application response generation. Liveness asks whether the process can continue running. Readiness asks whether traffic can safely be accepted. Configure dependency checks deliberately for readiness. A working status route alone proves neither database availability nor readiness. Actuator exposes aggregate health and the liveness and readiness groups under `/actuator/health` with component details hidden. Keep management endpoints on trusted infrastructure.

## Request identity and failures

For synchronous /api/ dispatches the filter creates a server UUID v4, ignores supplied IDs, sets the header and request attribute, and restores the previous SLF4J MDC requestId in finally. The log level pattern includes this value. Propagate context deliberately if asynchronous work is introduced. Avoid request dumps, credentials, rejected values, query strings and exception messages in application logs.

MVC failures use RFC 9457 application/problem+json. Example:

```json
{
  "type": "urn:river-edge:problem:NOT_FOUND",
  "title": "Not Found",
  "status": 404,
  "detail": "The requested resource was not found.",
  "instance": "urn:uuid:84c3fa80-9686-4cdc-8c42-3866024904a2",
  "code": "NOT_FOUND",
  "requestId": "84c3fa80-9686-4cdc-8c42-3866024904a2"
}
```

The instance identifies the occurrence without reflecting the requested URL. Use status and code for control flow.

| Status | Code |
| --- | --- |
| 400 | BAD_REQUEST or VALIDATION_FAILED |
| 404 | NOT_FOUND |
| 405 | METHOD_NOT_ALLOWED, with Allow when supplied by MVC |
| 406 | NOT_ACCEPTABLE |
| 415 | UNSUPPORTED_MEDIA_TYPE, with supported media headers when supplied |
| 500 | INTERNAL_ERROR |

Body validation reports at most 20 distinct safe field names with code INVALID under errors. Complex names become input. No rejected values or framework messages cross the boundary. Routing and test-only validation failures exercise the same advice. Container and proxy errors before MVC can have different representations.

The lowest-priority advice is scoped by the request attribute and leaves Actuator handling to Spring. Future security filters must implement the same sanitized 401/403 contract at their own boundary. Verify identity, authenticator MFA and operation authorization on the backend. No authentication or automatic retries exist here.

## Consumers

The shared client validates HTTP 200, service, v1, calendar-valid UTC timestamp, and matching UUID header and body. It selects only these fields. HTTP failures retain a valid header ID for support. Cancellation and a five-second diagnostic deadline are independent per request.

Admin's server-only checkAdminStatus and native checkMobileStatus return null without an origin. They run only on explicit invocation, with no UI wiring, stored credentials or synchronization. Public rendering has no status dependency. Use the [local smoke command](local-environment.md) for an independent live check.

No browser client needs cross-origin access. There is no CORS allowlist or credential sharing, including for ports 3100 and 3101. Server-side Next.js and native requests do not rely on browser CORS. Reject any future browser integration until its deployment origins, methods and headers are explicitly validated and tested. CORS cannot authorize an operation.

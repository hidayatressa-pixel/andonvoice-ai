# Security and responsible use

AndonVoice AI is a hackathon prototype and not a certified emergency or machine-safety system.

Controls include explicit write confirmation, schema validation, duplicate incident interlocks, role restrictions, bounded request bodies, optional bearer authentication for local development, timing-safe secret comparison, request rate limiting, security headers, Twilio request-signature validation, call-SID idempotency, server-side secret handling, and fictional demo data.

For production set `API_AUTH_MODE=required`, configure a high-entropy `MCP_API_KEY`, use TLS, configure Twilio webhook signature verification with the exact public HTTPS origin, attach durable storage, rotate credentials, restrict network access, replace demo identity with enterprise SSO, and connect changes to the site's formal authorization process.

Twilio outbound escalation uses a server-configured destination and authenticated application API. The telephone acknowledgement can only mark an incident as acknowledged; it cannot resolve or close it.

Do not commit Twilio, Firebase, Telegram, or AWS credentials. Never put secrets in `VITE_*` variables, because Vite embeds those values in browser assets.

Report security issues privately to the repository owner. Do not put credentials or real factory data in a public issue.

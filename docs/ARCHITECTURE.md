# AndonVoice AI Architecture

```mermaid
flowchart TD
  A[Operator voice or text] --> B[Web operator experience]
  A2[Operator telephone] --> T[Twilio Voice webhook]
  T --> T2[Speech transcript and intent extraction]
  T2 --> T3[Spoken or keypad confirmation]
  T3 --> H[Unified incident store]
  B --> C[Intent and entity parser]
  C --> D{Write action?}
  D -->|Yes| E[Human confirmation]
  E --> F[Role and duplicate interlocks]
  D -->|No| G[Read-only query]
  F --> H
  G --> H
  I[MCP client] --> J[Streamable HTTP /mcp]
  J --> F
  J --> G
  H --> K[Operational dashboards]
  H --> L[4M1E analysis]
  L --> M[Amazon Bedrock or deterministic fallback]
  H --> N[Telegram notifications]
  H --> O[Authenticated outbound Twilio escalation]
  O --> P[Leader keypad acknowledgement]
```

The web UI, REST adapter, MCP tools, and Twilio voice routes share the server incident store. The browser polls every two seconds in demo mode and falls back to local storage for static-only hosting.

## Trust boundaries

- Natural language and telephone transcripts are untrusted input and never directly change operational state.
- Web and MCP write tools require explicit confirmation fields.
- Inbound Twilio callbacks validate `X-Twilio-Signature` against the configured public HTTPS URL.
- Twilio incident creation requires explicit spoken or keypad confirmation and uses the call SID as an idempotency key.
- Outbound calls require application bearer authentication; the destination number is server-configured.
- Keypad acknowledgement can move an incident to acknowledged but cannot resolve or close it.
- Duplicate active incidents are rejected by line and category.
- Production API routes can require a timing-safe compared bearer token.
- Bedrock output is decision support; deterministic safety wording cannot be removed by model output.
- Persistence is opt-in through `INCIDENT_STORE_FILE`; secrets remain runtime environment variables.

## MCP surface

`POST /mcp` implements stateless Streamable HTTP. Tools: `create_andon_call`, `list_active_calls`, `get_downtime_summary`, `update_incident_status`, and `analyze_incident_4m1e`.

## Twilio surface

See [Twilio Voice setup](TWILIO_VOICE.md) for inbound reporting, outbound escalation, webhook configuration, and required secrets.

# Twilio Voice integration

This module adds telephone-based incident intake and outbound escalation without replacing the existing web, MCP, Firebase, Bedrock, or Telegram workflows.

## Inbound call flow

1. Twilio sends a signed request to `POST /api/twilio/voice`.
2. The caller describes the production line and abnormality in Indonesian.
3. Speech recognition returns a transcript to `POST /api/twilio/voice/report`.
4. The server extracts the line, incident category, and line-stop signal.
5. The caller explicitly confirms by voice or keypad before an incident is created.
6. The existing incident store and duplicate-active-call interlock are reused.

The call SID is recorded as an idempotency key so Twilio retries do not create duplicate incidents.

## Outbound escalation

An authenticated application client can call `POST /api/twilio/escalate` with `{"ticketNo":"AV-..." }`. The server calls the configured leader phone, reads the incident summary, and offers keypad acknowledgement. Pressing 1 changes the incident to `acknowledged`; it never closes or resolves an incident.

The destination number is configured server-side and is not accepted from the request body.

## Required environment variables

- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN` (secret; never expose with a `VITE_` prefix)
- `TWILIO_FROM_NUMBER` (Twilio-owned voice-capable number)
- `TWILIO_LEADER_PHONE_NUMBER` (E.164 format, e.g. +628...)
- `TWILIO_WEBHOOK_BASE_URL` (public HTTPS origin, e.g. https://your-service.onrender.com)
- `TWILIO_GATHER_LANGUAGE` (defaults to `id-ID`; must be supported by the selected Twilio STT model)
- `TWILIO_TTS_LANGUAGE` (optional; leave unset to use the Twilio account default voice)

Configure the Twilio phone number's Voice webhook as:

`https://your-service.onrender.com/api/twilio/voice`

Use HTTP POST. Keep the webhook base URL exactly aligned with the public hostname Twilio calls; signature verification depends on the full externally visible URL. In production HTTPS is mandatory.

## Security and operational notes

- All Twilio callbacks validate `X-Twilio-Signature` using the Auth Token and configured public URL.
- Outbound initiation uses the application's bearer authentication and server-side destination configuration.
- Webhook routes are rate limited and have a bounded URL-encoded request body.
- Do not expose the Twilio Auth Token to browser code, logs, screenshots, or public repositories.
- Configure a production `MCP_API_KEY` and set `API_AUTH_MODE=required`.
- Use a persistent incident store or Firebase production adapter. The in-memory store is not durable across restarts.
- Validate local Twilio number capabilities, Indonesian speech recognition quality, and Indonesian text-to-speech availability in the actual Twilio account before a live factory pilot.
- This is a communication aid, not an emergency calling system or certified machine-safety control.

## Indonesian language compatibility

The Gather recognition locale and Say voice locale are configurable separately. Do not assume every Twilio speech provider/model supports Indonesian: Twilio documents that Gather language support depends on the selected Google STT or Deepgram model, and unsupported combinations fail the Gather step. Validate `id-ID` with the exact model enabled in your Twilio account before using live calls. In this first version, DTMF is available for confirmation and leader acknowledgement, not for entering a free-form incident description; keep the existing web form or a human operator as the fallback if speech recognition is unavailable. TTS language and voice availability is a separate account configuration and must also be tested; if the account default voice is not suitable for Bahasa Indonesia, use an approved recorded prompt or a compatible external TTS provider. See the [Gather language documentation](https://www.twilio.com/docs/voice/twiml/gather) and [TTS voice/language list](https://www.twilio.com/docs/voice/twiml/say/text-speech).

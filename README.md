# AndonVoice AI

> Alexa+- and MCP-powered manufacturing incident response with human confirmation, role controls, traceable Andon workflows, and Twilio Voice escalation.

**Live static judge demo:** https://hidayatressa-pixel.github.io/andonvoice-ai/

AndonVoice AI is the open-source hackathon edition of a real shop-floor Andon system. It turns natural-language operator requests into safe, structured actions while keeping people responsible for every operational write.

## Why it matters

During a line stop, operators should not have to navigate several screens before the right responder knows what happened. AndonVoice accepts voice, telephone, or text reports, identifies the line and category, asks for confirmation, and reuses one incident workflow for every channel.

## Hackathon tracks

- **Primary experience:** Alexa+-style simulated voice/text experience
- **Voice channel:** Twilio Programmable Voice inbound and outbound
- **MCP transport:** stateless Streamable HTTP at `POST /mcp`
- **AWS intelligence:** Amazon Bedrock Runtime integration with deterministic 4M1E fallback

## Working features

- Visual operator, responder, administration, analytics, and plant-map surfaces
- Browser speech recognition when supported
- Natural-language intent parsing for create, list, and downtime requests
- Twilio inbound voice reporting with spoken/keypad confirmation
- Twilio outbound escalation to a configured leader phone
- Keypad acknowledgement without permission to close an incident
- Twilio signature verification and Call SID idempotency
- Human confirmation before write actions
- Duplicate active-call interlock and role-controlled closure
- Five MCP tools exposed over Streamable HTTP
- Firebase production adapter and self-contained demo mode
- Audit trail, Telegram notifications, master-data import/export, and bilingual UI

## MCP tools

| Tool | Mode | Safety rule |
| --- | --- | --- |
| `create_andon_call` | Write | `confirmed: true` required; duplicate active calls rejected |
| `list_active_calls` | Read | May be filtered by production line |
| `get_downtime_summary` | Read | Returns active stops and longest duration |
| `update_incident_status` | Write | Confirmation required; closure restricted by role |
| `analyze_incident_4m1e` | Read | Decision support only; cannot change incident state |

## Quick start

Requirements: Node.js 20 or later.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Without Firebase variables, the app uses demo mode and fictional production lines.

## Twilio setup

See [Twilio Voice integration](docs/TWILIO_VOICE.md). Configure the required server-only variables in your hosting provider, then set your Twilio phone number's Voice webhook to `POST https://YOUR_PUBLIC_HOST/api/twilio/voice`.

For production, set `API_AUTH_MODE=required` and configure `MCP_API_KEY`. The Twilio Auth Token must never be exposed in browser code or committed to Git.

## Verify

```bash
npm run lint
npm test
npm run build
```

## Safety design

- AI cannot silently create or close incidents.
- Missing production-line context blocks telephone incident creation.
- Telephone reports require explicit confirmation.
- Duplicate active calls and repeated Twilio Call SIDs are rejected.
- Only supervisor, manager, or admin roles may close an MCP incident.
- Outbound telephone acknowledgement cannot resolve an incident.
- The hackathon demo contains fictional production lines and no employer data.
- This prototype is not a certified safety system and must not replace emergency controls.

## Deployment and submission

- [Deployment guide](docs/DEPLOYMENT.md)
- [Architecture and trust boundaries](docs/ARCHITECTURE.md)
- [Twilio Voice setup](docs/TWILIO_VOICE.md)
- [Three-minute demo script](docs/DEMO_SCRIPT.md)
- [Devpost submission draft](docs/DEVPOST_SUBMISSION.md)
- [Security and responsible-use model](docs/SECURITY.md)

## License

Apache-2.0. See [LICENSE](LICENSE).

Copyright 2026 Ressa Hidayat / After Project.

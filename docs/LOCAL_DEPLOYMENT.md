# Local Server Deployment (Windows)

This guide runs the AndonVoice AI Express + React application on a Windows PC/server. Endpoints on the same plant LAN open the server by its LAN IPv4 address. In Firebase mode, the browser clients connect directly to the company's Firebase project for Auth and Firestore; the local Express server serves the application and handles server-side routes such as Telegram notifications.

## 1. Requirements

- Windows 10/11 or Windows Server supported by the installed Node.js release.
- Node.js 20 LTS or later and npm.
- A stable LAN connection.
- A Firebase project owned/managed by the receiving organization for production handover.
- Telegram bot credentials only if Telegram notifications are enabled.

Do not use a personal Firebase project or personal Telegram bot for the company's production deployment.

## 2. Install and configure

1. Copy/clone this repository to the server PC and check out branch `deployment/local-server-firebase`.
2. Run `deployment\\install-local.bat`.
3. The script creates `.env` from `.env.example` if needed, opens it in Notepad, installs dependencies, then builds the production bundle after you save the configuration.
4. For the intended company Firebase deployment, set `VITE_DATA_PROVIDER=firebase` and fill in all Firebase values listed below before closing Notepad.
5. If you intentionally want an isolated demo using browser-local demo data, leave `VITE_DATA_PROVIDER=demo`.

Never commit `.env`, service-account JSON, bot tokens, or other credentials.

## 3. Configure Firebase

Set these values in `.env`:

- `VITE_DATA_PROVIDER=firebase`
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_DATABASE_ID=(default)` unless the project uses a named Firestore database.

The Firebase web configuration is bundled into the browser application at build time. These values are not server secrets; access control must be enforced by Firebase Authentication and Firestore Security Rules. Configure the Firebase project's authorized domains for the server hostname/IP as required by the authentication method.

Optional Telegram settings are server-side only:

- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`

Do not prefix Telegram credentials with `VITE_`.

The startup script rebuilds the frontend each time it runs so that changes to `VITE_*` values in `.env` are applied. Do not edit `.env` while the service is running; stop it and restart with the batch file.

## 4. Start the service

Run `deployment\\start-local.bat`.

The server binds to `0.0.0.0` and defaults to port `3000`:

- On the server: `http://localhost:3000`
- From an endpoint: `http://<SERVER-LAN-IP>:3000`

Find the server IPv4 address with `ipconfig`. Reserve that address in DHCP or assign a static address through the company's IT/network team. Do not assume the example address in any demo material is the production address.

## 5. Windows Firewall and LAN

Ask the company's IT team to create an inbound TCP rule for the selected application port (default `3000`) restricted to the approved plant subnet. Do not expose the port to public networks or configure router port forwarding.

Test from one endpoint first, then roll out to the remaining endpoints. Confirm endpoint VLANs, DNS, firewall policy, and Wi-Fi/Ethernet isolation with IT.

## 6. Health checks

From the server or an endpoint, open:

- `http://<SERVER-LAN-IP>:3000/api/health`
- `http://<SERVER-LAN-IP>:3000/api/ready`

Then test sign-in, incident creation, status changes, role permissions, Firestore persistence/synchronization, Telegram delivery (if enabled), and MCP initialization. The main Andon application uses Firestore directly in Firebase mode; it does not mirror those records into the separate Express hackathon incident store.

## 7. Important operational limitations

- This is a LAN-hosted application, not a fully offline application. Firebase and Telegram require outbound internet access.
- The separate Express `/api/hackathon/incidents` store and its `INCIDENT_STORE_FILE` option are not the main Firestore Andon data path. Do not treat them as synchronized.
- The current `/api/ready` endpoint reports readiness flags; it does not prove that Firebase, Telegram, or persistent storage is reachable.
- Configure backups, monitoring, Windows service supervision, patching, account ownership, and recovery procedures with company IT before operational handover.
- This prototype is not a certified safety system and must not replace emergency controls or approved plant procedures.

## 8. Handover checklist

- [ ] Company owns the server PC and operating-system account.
- [ ] Company owns Firebase project, billing, Auth configuration, and Firestore rules.
- [ ] Company owns Telegram bot/chat configuration if used.
- [ ] LAN IP reservation and firewall rule approved by IT.
- [ ] Secrets stored outside source control and access limited.
- [ ] Backup and restore procedure tested.
- [ ] 20 endpoint connectivity and role permissions tested.
- [ ] Incident lifecycle, duplicate guard, Telegram escalation, and report export tested.
- [ ] IT receives installation, configuration, support, and recovery documentation.

import { createHmac, timingSafeEqual } from "node:crypto";
import express, { type Express, type Request, type Response } from "express";
import { createIncident, listIncidents, updateIncident } from "./hackathonStore";
import { analyzeIncident } from "./incidentIntelligence";
import { apiRateLimit, safeTokenEqual } from "./security";

type VoiceCategory = "machine" | "material" | "quality" | "safety" | "leader";
type TwilioParams = Record<string, string>;

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function buildTwilioSignature(url: string, params: TwilioParams, authToken: string): string {
  const payload = url + Object.keys(params).sort().map((key) => key + params[key]).join("");
  return createHmac("sha1", authToken).update(payload, "utf8").digest("base64");
}

export function verifyTwilioSignature(url: string, params: TwilioParams, signature: string, authToken: string): boolean {
  if (!signature || !authToken) return false;
  return safeEqual(buildTwilioSignature(url, params, authToken), signature);
}

export function classifyVoiceReport(text: string): { line: string | null; category: VoiceCategory; lineStopped: boolean } {
  const lineMatch = text.match(/\b(?:line|lini)\s*[:#-]?\s*([a-z0-9][a-z0-9_-]{0,19})/i);
  const normalized = text.toLowerCase();
  let category: VoiceCategory = "machine";
  if (/material|part|komponen|bahan|stock|stok/i.test(normalized)) category = "material";
  else if (/quality|kualitas|defect|cacat|ng\b|reject/i.test(normalized)) category = "quality";
  else if (/safety|keselamatan|unsafe|bahaya|cedera/i.test(normalized)) category = "safety";
  else if (/leader|supervisor|andon person|panggil leader/i.test(normalized)) category = "leader";
  else if (/machine|mesin|sensor|motor|jig|clamp|odc|robot|breakdown/i.test(normalized)) category = "machine";
  return {
    line: lineMatch?.[1]?.toUpperCase() ?? null,
    category,
    lineStopped: /line\s*stop|lini\s*berhenti|produksi\s*berhenti|mesin\s*berhenti|berhenti\s*produksi/i.test(normalized)
  };
}

function xmlEscape(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

function sendTwiml(res: Response, body: string): void {
  res.type("text/xml").status(200).send(`<?xml version="1.0" encoding="UTF-8"?><Response>${body}</Response>`);
}

function say(text: string): string {
  const language = process.env.TWILIO_TTS_LANGUAGE?.trim();
  const languageAttribute = language ? ` language="${xmlEscape(language)}"` : "";
  return `<Say${languageAttribute}>${xmlEscape(text)}</Say>`;
}

function gatherLanguageAttribute(): string {
  const language = process.env.TWILIO_GATHER_LANGUAGE?.trim() || "id-ID";
  return ` language="${xmlEscape(language)}"`;
}

function publicUrl(path: string, query?: Record<string, string>): string {
  const base = process.env.TWILIO_WEBHOOK_BASE_URL?.trim().replace(/\/$/, "");
  if (!base) throw new Error("TWILIO_WEBHOOK_BASE_URL is not configured");
  const url = new URL(path, base);
  for (const [key, value] of Object.entries(query ?? {})) url.searchParams.set(key, value);
  return url.toString();
}

function verifyRequest(req: Request): boolean {
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const base = process.env.TWILIO_WEBHOOK_BASE_URL?.trim().replace(/\/$/, "");
  const signature = req.get("X-Twilio-Signature") ?? "";
  if (!authToken || !base) return false;
  try {
    const configured = new URL(base);
    if (process.env.NODE_ENV === "production" && configured.protocol !== "https:") return false;
    const requestUrl = `${base}${req.originalUrl}`;
    const params = req.method === "POST"
      ? Object.fromEntries(Object.entries(req.body ?? {}).map(([key, value]) => [key, String(value)]))
      : {};
    return verifyTwilioSignature(requestUrl, params, signature, authToken);
  } catch {
    return false;
  }
}

function getString(value: unknown, max = 1000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function gatherReport(): string {
  const action = xmlEscape(publicUrl("/api/twilio/voice/report"));
  return `<Gather input="speech" ${gatherLanguageAttribute()} speechTimeout="auto" action="${action}" method="POST">${say("Silakan sebutkan nama line, jenis gangguan, dan apakah produksi berhenti. Contoh: gangguan sensor di line HLA A, line stop.")}</Gather>${say("Saya belum menerima laporan. Silakan hubungi kembali jika gangguan masih terjadi.")}`;
}

function getIncidentByTicket(ticketNo: string) {
  return listIncidents().find((incident) => incident.ticketNo === ticketNo);
}

export function mountTwilioVoiceRoutes(app: Express): void {
  app.use("/api/twilio", express.urlencoded({ extended: false, limit: "16kb" }));
  app.use("/api/twilio", apiRateLimit);

  app.post("/api/twilio/voice", (req, res) => {
    if (!verifyRequest(req)) return res.status(403).json({ error: "INVALID_TWILIO_SIGNATURE" });
    return sendTwiml(res, gatherReport());
  });

  app.post("/api/twilio/voice/report", async (req, res) => {
    if (!verifyRequest(req)) return res.status(403).json({ error: "INVALID_TWILIO_SIGNATURE" });
    const speech = getString(req.body?.SpeechResult);
    if (speech.length < 5) return sendTwiml(res, `${say("Maaf, laporan belum terdengar jelas.")}${gatherReport()}`);

    const parsed = classifyVoiceReport(speech);
    if (!parsed.line) {
      const retry = `<Gather input="speech" ${gatherLanguageAttribute()} speechTimeout="auto" action="${xmlEscape(publicUrl("/api/twilio/voice/report"))}" method="POST">${say("Saya belum menangkap nama line. Mohon sebutkan line, misalnya HLA A.")}</Gather>`;
      return sendTwiml(res, retry + say("Laporan dibatalkan karena nama line tidak tersedia."));
    }

    const analysis = await analyzeIncident(speech);
    const dimensionLabel: Record<string, string> = { man: "manusia", machine: "mesin", material: "material", method: "metode", environment: "lingkungan" };
    const callSid = getString(req.body?.CallSid, 64);
    const params = new URLSearchParams({
      line: parsed.line,
      category: parsed.category,
      description: speech.slice(0, 500),
      lineStopped: String(parsed.lineStopped),
      callSid
    });
    const action = xmlEscape(publicUrl("/api/twilio/voice/confirm", Object.fromEntries(params.entries())));
    const summary = `Saya memahami gangguan ${parsed.category} pada line ${parsed.line}${parsed.lineStopped ? ", dengan kondisi line stop" : ""}. Analisis awal 4M1E mengarah ke faktor ${dimensionLabel[analysis.primaryDimension] ?? "lainnya"}. Ini hipotesis awal, bukan kesimpulan. Apakah laporan ini benar? Tekan 1 atau ucapkan ya untuk mengirim, tekan 2 atau ucapkan tidak untuk membatalkan.`;
    return sendTwiml(res, `<Gather input="dtmf speech" numDigits="1" ${gatherLanguageAttribute()} speechTimeout="auto" action="${action}" method="POST">${say(summary)}</Gather>${say("Tidak ada konfirmasi. Laporan tidak dibuat.")}`);
  });

  app.post("/api/twilio/voice/confirm", (req, res) => {
    if (!verifyRequest(req)) return res.status(403).json({ error: "INVALID_TWILIO_SIGNATURE" });
    const line = getString(req.query.line, 80);
    const category = getString(req.query.category, 20);
    const description = getString(req.query.description, 500);
    const callSid = getString(req.query.callSid, 64);
    const confirmation = `${getString(req.body?.Digits, 2)} ${getString(req.body?.SpeechResult, 30)}`.toLowerCase();
    if (!["machine", "material", "quality", "safety", "leader"].includes(category) || !line || !description) {
      return sendTwiml(res, say("Data laporan tidak valid. Laporan tidak dibuat."));
    }
    if (!/(^|\s)1(\s|$)|\bya\b|\bbenar\b|\bsetuju\b/.test(confirmation)) {
      return sendTwiml(res, say("Baik, laporan dibatalkan. Terima kasih."));
    }

    const result = createIncident({
      line,
      category: category as VoiceCategory,
      description,
      lineStopped: req.query.lineStopped === "true",
      createdBy: "TWILIO-VOICE",
      source: "twilio",
      sourceCallSid: callSid || undefined
    });
    if (result.duplicate) return sendTwiml(res, say(`Panggilan ini sudah diproses dengan nomor ${result.duplicate.ticketNo}. Saya tidak membuat laporan ganda.`));
    return sendTwiml(res, say(`Laporan berhasil dibuat dengan nomor ${result.incident?.ticketNo}. Tim terkait akan menerima notifikasi sesuai konfigurasi sistem. Terima kasih.`));
  });

  app.post("/api/twilio/escalate", (req, res, next) => {
    const expected = process.env.MCP_API_KEY?.trim();
    const authorization = req.get("authorization") ?? "";
    const supplied = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
    if (!expected) return res.status(503).json({ error: "OUTBOUND_API_AUTH_NOT_CONFIGURED" });
    if (!supplied || !safeTokenEqual(supplied, expected)) return res.status(401).json({ error: "UNAUTHORIZED" });
    return next();
  }, async (req, res) => {
    const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
    const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
    const from = process.env.TWILIO_FROM_NUMBER?.trim();
    const to = process.env.TWILIO_LEADER_PHONE_NUMBER?.trim();
    const ticketNo = getString(req.body?.ticketNo, 40);
    if (!accountSid || !authToken || !from || !to || !process.env.TWILIO_WEBHOOK_BASE_URL) {
      return res.status(503).json({ error: "TWILIO_OUTBOUND_NOT_CONFIGURED" });
    }
    const incident = getIncidentByTicket(ticketNo);
    if (!incident) return res.status(404).json({ error: "INCIDENT_NOT_FOUND" });
    try {
      const form = new URLSearchParams({
        To: to,
        From: from,
        Url: publicUrl("/api/twilio/outbound", { ticketNo }),
        Method: "GET"
      });
      const credentials = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
      const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Calls.json`, {
        method: "POST",
        headers: { Authorization: `Basic ${credentials}`, "Content-Type": "application/x-www-form-urlencoded" },
        body: form
      });
      const payload = await response.json() as { sid?: string; message?: string };
      if (!response.ok || !payload.sid) {
        console.error("Twilio outbound call failed", response.status, payload.message);
        return res.status(502).json({ error: "TWILIO_CALL_FAILED" });
      }
      return res.status(202).json({ ok: true, callSid: payload.sid, ticketNo });
    } catch (error) {
      console.error("Twilio outbound call request failed", error);
      return res.status(502).json({ error: "TWILIO_CALL_FAILED" });
    }
  });

  app.get("/api/twilio/outbound", (req, res) => {
    if (!verifyRequest(req)) return res.status(403).json({ error: "INVALID_TWILIO_SIGNATURE" });
    const ticketNo = getString(req.query.ticketNo, 40);
    const incident = getIncidentByTicket(ticketNo);
    if (!incident) return sendTwiml(res, say("Laporan tidak ditemukan."));
    const action = xmlEscape(publicUrl("/api/twilio/acknowledge", { ticketNo }));
    const prompt = `Perhatian. Ada laporan Andon pada line ${incident.line}. Kategori ${incident.category}. Deskripsi: ${incident.description}. ${incident.lineStopped ? "Kondisi line stop." : ""} Tekan 1 untuk mengonfirmasi bahwa Anda menerima eskalasi ini.`;
    return sendTwiml(res, `<Gather input="dtmf" numDigits="1" action="${action}" method="POST">${say(prompt)}</Gather>${say("Konfirmasi tidak diterima. Silakan periksa dashboard Andon.")}`);
  });

  app.post("/api/twilio/acknowledge", (req, res) => {
    if (!verifyRequest(req)) return res.status(403).json({ error: "INVALID_TWILIO_SIGNATURE" });
    const ticketNo = getString(req.query.ticketNo, 40);
    if (getString(req.body?.Digits, 1) !== "1") return sendTwiml(res, say("Eskalasi belum dikonfirmasi."));
    const incident = getIncidentByTicket(ticketNo);
    if (!incident) return sendTwiml(res, say("Laporan tidak ditemukan."));
    updateIncident(incident.id, "acknowledged");
    return sendTwiml(res, say(`Terima kasih. Laporan ${ticketNo} telah ditandai diterima.`));
  });
}

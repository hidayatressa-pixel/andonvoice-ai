import { describe, expect, it } from "vitest";
import { buildTwilioSignature, classifyVoiceReport, verifyTwilioSignature } from "./twilioVoice";

describe("Twilio Voice integration helpers", () => {
  it("classifies Indonesian and English shop-floor reports", () => {
    expect(classifyVoiceReport("Gangguan sensor di line HLA-A, line stop")).toEqual({
      line: "HLA-A", category: "machine", lineStopped: true
    });
    expect(classifyVoiceReport("Material shortage on line RCL2")).toEqual({
      line: "RCL2", category: "material", lineStopped: false
    });
  });

  it("requires a line identifier before creating an incident", () => {
    expect(classifyVoiceReport("sensor mesin rusak").line).toBeNull();
  });

  it("validates Twilio's HMAC signature over URL and sorted parameters", () => {
    const url = "https://example.com/api/twilio/voice?source=test";
    const params = { SpeechResult: "sensor fault", CallSid: "CA123" };
    const signature = buildTwilioSignature(url, params, "test-auth-token");
    expect(verifyTwilioSignature(url, params, signature, "test-auth-token")).toBe(true);
    expect(verifyTwilioSignature(url, params, signature, "wrong-token")).toBe(false);
    expect(verifyTwilioSignature(url, { ...params, SpeechResult: "tampered" }, signature, "test-auth-token")).toBe(false);
  });
});

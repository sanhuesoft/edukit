import test from "node:test";
import assert from "node:assert/strict";
import { computeProfekitSessionSig, sanitizeNextPath } from "./profekitSso";

test("computeProfekitSessionSig en Horarios detecta cambios de sesión e impersonation", () => {
  assert.equal(computeProfekitSessionSig(undefined), null);
  const s1 = computeProfekitSessionSig("token_1");
  const s2 = computeProfekitSessionSig("token_2");
  const s3 = computeProfekitSessionSig("token_1", "imp_1.abc");
  assert.ok(s1);
  assert.notEqual(s1, s2);
  assert.notEqual(s1, s3);
});

test("sanitizeNextPath en Horarios rechaza URLs externas y bucles", () => {
  assert.equal(sanitizeNextPath("/app"), "/app");
  assert.equal(sanitizeNextPath("https://evil.example"), "/app");
  assert.equal(sanitizeNextPath("//evil.example"), "/app");
  assert.equal(sanitizeNextPath("/api/auth/profekit/sync"), "/app");
});

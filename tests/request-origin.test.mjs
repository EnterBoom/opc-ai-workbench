import assert from "node:assert/strict";
import test from "node:test";

import { isSameRequestOrigin } from "../lib/request-origin.mjs";

function request(origin, host, forwardedHost = "") {
  return new Request("http://127.0.0.1:3002/api/team/workspaces", {
    headers: { ...(origin ? { origin } : {}), host, ...(forwardedHost ? { "x-forwarded-host": forwardedHost } : {}) }
  });
}

test("Origin must match the real Host across a trusted HTTPS tunnel", () => {
  assert.equal(isSameRequestOrigin(request("https://opc-test.trycloudflare.com", "opc-test.trycloudflare.com")), true);
  assert.equal(isSameRequestOrigin(request("https://evil.example", "opc-test.trycloudflare.com")), false);
  assert.equal(isSameRequestOrigin(request("https://opc-test.trycloudflare.com", "127.0.0.1:3002", "opc-test.trycloudflare.com")), false);
  assert.equal(isSameRequestOrigin(request("http://localhost:3002", "127.0.0.1:3002")), true);
  assert.equal(isSameRequestOrigin(request("", "127.0.0.1:3002")), true);
});

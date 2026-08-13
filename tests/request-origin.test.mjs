import assert from "node:assert/strict";
import test from "node:test";

import { isSameRequestOrigin } from "../lib/request-origin.mjs";

function request(origin, host, forwardedHost = "", forwardedProto = "") {
  return new Request("http://127.0.0.1:3002/api/team/workspaces", {
    headers: { ...(origin ? { origin } : {}), host, ...(forwardedHost ? { "x-forwarded-host": forwardedHost } : {}), ...(forwardedProto ? { "x-forwarded-proto": forwardedProto } : {}) }
  });
}

test("Origin must match the real Host behind a reverse proxy", () => {
  assert.equal(isSameRequestOrigin(request("https://opc.company.cn", "opc.company.cn")), true);
  assert.equal(isSameRequestOrigin(request("https://evil.example", "opc.company.cn")), false);
  assert.equal(isSameRequestOrigin(request("https://opc.company.cn", "127.0.0.1:3002", "opc.company.cn", "https")), false);
  assert.equal(isSameRequestOrigin(request("http://localhost:3002", "127.0.0.1:3002")), true);
  assert.equal(isSameRequestOrigin(request("http://localhost:3003", "127.0.0.1:3002")), false);
  assert.equal(isSameRequestOrigin(request("", "127.0.0.1:3002")), true);
});

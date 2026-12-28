import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { createHmac, createHash } from "node:crypto";
import { route } from "./worker.mjs";

const db = new DatabaseSync(":memory:");
db.exec(readFileSync("schema.sql", "utf8"));
const env = {
  DB: {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        bind: (...args) => ({
          first: () => stmt.get(...args),
          run: () => stmt.run(...args),
        }),
      };
    },
  },
  DOKU_ID: "test",
  DOKU_SECRET: "fixture",
};
const req = (path, data) =>
  new Request(
    "https://example.test/api/" + path,
    data ? { method: "POST", body: JSON.stringify(data) } : {},
  );
const owner = async () => "alice";
test("requires account and rejects higher designs", async () => {
  assert.equal((await route(req("drafts"), env)).status, 401);
  assert.equal(
    (
      await route(
        req("drafts", { title: "Demo", tier: "alive", template: "astara" }),
        env,
        owner,
      )
    ).status,
    400,
  );
});
test("private draft, sandbox checkout and idempotent callback", async (t) => {
  const { id } = await (
    await route(
      req("drafts", { title: "Contoh", tier: "beyond", template: "telaga" }),
      env,
      owner,
    )
  ).json();
  assert.ok(id);
  assert.equal(
    (await route(req("drafts/" + id), env, async () => "bob")).status,
    404,
  );
  assert.equal((await route(req("drafts/" + id), env, owner)).status, 200);
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://api-sandbox.doku.com/checkout/v1/payment");
    assert.equal(JSON.parse(options.body).order.amount, 199000);
    return Response.json({
      response: { payment: { url: "https://sandbox.doku.com/example" } },
    });
  });
  const checkout = await route(
    req("drafts/" + id + "/checkout", {}),
    env,
    owner,
  );
  assert.equal(checkout.status, 200);
  const order = db
    .prepare("SELECT invoice AS invoice_number, amount FROM orders")
    .get();
  const notify = (amount, valid = true) => {
    const body = JSON.stringify({
      order: { ...order, amount },
      transaction: { status: "SUCCESS" },
    });
    const time = new Date().toISOString(),
      digest = createHash("sha256").update(body).digest("base64");
    const input =
      "Client-Id:test\nRequest-Id:abc\nRequest-Timestamp:" +
      time +
      "\nRequest-Target:/api/doku\nDigest:" +
      digest;
    const signature =
      "HMACSHA256=" +
      createHmac("sha256", valid ? "fixture" : "invalid")
        .update(input)
        .digest("base64");
    return route(
      new Request("https://example.test/api/doku", {
        method: "POST",
        body,
        headers: {
          "Client-Id": "test",
          "Request-Id": "abc",
          "Request-Timestamp": time,
          Signature: signature,
        },
      }),
      env,
    );
  };
  assert.equal((await notify(order.amount, false)).status, 401);
  assert.equal((await notify(1)).status, 400);
  // Even a matching payment must not activate an incompatible draft.
  db.prepare("UPDATE drafts SET version='astara@1' WHERE id=?").run(id);
  assert.equal((await notify(order.amount)).status, 400);
  assert.equal(
    db.prepare("SELECT paid FROM orders WHERE draft=?").get(id).paid,
    null,
  );
  db.prepare("UPDATE drafts SET version='telaga@1' WHERE id=?").run(id);
  assert.equal((await notify(order.amount)).status, 200);
  assert.ok(db.prepare("SELECT paid FROM orders").get().paid);
  db.exec("UPDATE orders SET paid=123");
  assert.equal((await notify(order.amount)).status, 200);
  assert.equal(db.prepare("SELECT paid FROM orders").get().paid, 123);
});

test("all 25 tier and design combinations use the server registry", async () => {
  const tiers = ["essential", "alive", "story", "beyond", "infinity"];
  const designs = ["hilal", "telaga", "savana", "angkasa", "astara"];
  for (const [rank, tier] of tiers.entries()) {
    for (const [minimum, template] of designs.entries()) {
      const response = await route(
        req("drafts", { title: "Demo", tier, template }),
        env,
        owner,
      );
      assert.equal(
        response.status,
        rank >= minimum ? 201 : 400,
        tier + " / " + template,
      );
    }
  }
});

test("an old incompatible Essential draft cannot reach checkout", async () => {
  const { id } = await (
    await route(
      req("drafts", { title: "Demo", tier: "essential", template: "hilal" }),
      env,
      owner,
    )
  ).json();
  for (const version of ["telaga@1", "astara@1", "hilal@2", "unknown@1"]) {
    db.prepare("UPDATE drafts SET version=? WHERE id=?").run(version, id);
    assert.equal(
      (await route(req("drafts/" + id + "/checkout", {}), env, owner)).status,
      409,
    );
  }
  assert.equal(
    db.prepare("SELECT count(*) n FROM orders WHERE draft=?").get(id).n,
    0,
  );
});

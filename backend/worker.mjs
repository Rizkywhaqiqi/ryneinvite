import { createRemoteJWKSet, jwtVerify } from "jose";

const plans = {
  essential: 49000,
  alive: 99000,
  story: 149000,
  beyond: 199000,
  infinity: 249000,
};
const tiers = ["essential", "alive", "story", "beyond", "infinity"];
const registry = {
  hilal: "essential",
  telaga: "alive",
  savana: "story",
  angkasa: "beyond",
  astara: "infinity",
};
function allows(tier, template) {
  return (
    typeof template === "string" &&
    Object.hasOwn(registry, template) &&
    tiers.includes(tier) &&
    tiers.includes(registry[template]) &&
    tiers.indexOf(tier) >= tiers.indexOf(registry[template])
  );
}
function validDesign({ tier, version }) {
  const [slug, v, ...rest] = version.split("@");
  return v === "1" && rest.length === 0 && allows(tier, slug);
}
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const enc = (s) => new TextEncoder().encode(s);
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
let keys;
async function authenticate(req, env) {
  if (
    !env.ISSUER?.startsWith("https://") ||
    !env.AUDIENCE ||
    !env.JWKS?.startsWith("https://")
  )
    return;
  const h = req.headers.get("Authorization");
  if (!h?.startsWith("Bearer ")) return;
  keys ??= createRemoteJWKSet(new URL(env.JWKS));
  const { payload } = await jwtVerify(h.slice(7), keys, {
    issuer: env.ISSUER,
    audience: env.AUDIENCE,
    algorithms: ["RS256"],
    requiredClaims: ["sub", "exp"],
  });
  return payload.sub;
}
export async function mac(secret, id, requestId, time, target, raw, signature) {
  const digest = b64(await crypto.subtle.digest("SHA-256", enc(raw)));
  const message = enc(
    [
      "Client-Id:" + id,
      "Request-Id:" + requestId,
      "Request-Timestamp:" + time,
      "Request-Target:" + target,
      "Digest:" + digest,
    ].join("\n"),
  );
  const key = await crypto.subtle.importKey(
    "raw",
    enc(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
  if (signature !== undefined) {
    if (!/^HMACSHA256=[A-Za-z0-9+/]{43}=$/.test(signature)) return false;
    return crypto.subtle.verify(
      "HMAC",
      key,
      Uint8Array.from(atob(signature.slice(11)), (c) => c.charCodeAt(0)),
      message,
    );
  }
  return "HMACSHA256=" + b64(await crypto.subtle.sign("HMAC", key, message));
}
async function notify(req, env) {
  const h = req.headers,
    id = h.get("Client-Id"),
    time = h.get("Request-Timestamp"),
    rid = h.get("Request-Id");
  if (
    !env.DOKU_SECRET ||
    !id ||
    id !== env.DOKU_ID ||
    !rid ||
    !(Math.abs(Date.parse(time) - Date.now()) < 300000)
  )
    return json({}, 401);
  const raw = await req.text();
  if (
    !(await mac(
      env.DOKU_SECRET,
      id,
      rid,
      time,
      "/api/doku",
      raw,
      h.get("Signature") || "",
    ))
  )
    return json({}, 401);
  const { order, transaction } = JSON.parse(raw);
  if (transaction?.status !== "SUCCESS") return json({});
  const row = await env.DB.prepare(
    "SELECT o.amount,d.tier,d.version FROM orders o JOIN drafts d ON d.id=o.draft WHERE o.invoice=?",
  )
    .bind(order.invoice_number)
    .first();
  if (
    !row ||
    row.amount !== order.amount ||
    !validDesign(row) ||
    plans[row.tier] !== row.amount
  )
    return json({}, 400);
  await env.DB.prepare(
    "UPDATE orders SET paid=unixepoch() WHERE invoice=? AND paid IS NULL",
  )
    .bind(order.invoice_number)
    .run();
  return json({});
}
async function checkout(env, draft) {
  if (!env.DOKU_SECRET || !env.DOKU_ID) return json({}, 503);
  const invoice = "RY" + draft.id.replaceAll("-", "").slice(0, 26);
  const amount = plans[draft.tier];
  await env.DB.prepare(
    "INSERT OR IGNORE INTO orders(invoice,draft,amount) VALUES(?,?,?)",
  )
    .bind(invoice, draft.id, amount)
    .run();
  const row = await env.DB.prepare("SELECT * FROM orders WHERE draft=?")
    .bind(draft.id)
    .first();
  if (!row || row.amount !== amount)
    return json({ error: "order_changed" }, 409);
  if (row.paid || row.redirect)
    return json({ paid: !!row.paid, url: row.redirect });
  const target = "/checkout/v1/payment",
    rid = crypto.randomUUID(),
    time = new Date().toISOString().slice(0, 19) + "Z";
  const body = JSON.stringify({
    order: { invoice_number: invoice, amount: row.amount },
    payment: { payment_due_date: 60, payment_method_types: ["QRIS"] },
  });
  const signature = await mac(
    env.DOKU_SECRET,
    env.DOKU_ID,
    rid,
    time,
    target,
    body,
  );
  const r = await fetch("https://api-sandbox.doku.com" + target, {
    method: "POST",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      "Client-Id": env.DOKU_ID,
      "Request-Id": rid,
      "Request-Timestamp": time,
      Signature: signature,
    },
    body,
  });
  if (!r.ok) return json({}, 502);
  const url = (await r.json()).response?.payment?.url;
  if (!url || !/^https:\/\/([a-z0-9-]+\.)*doku\.com\//i.test(url))
    return json({}, 502);
  await env.DB.prepare("UPDATE orders SET redirect=? WHERE invoice=?")
    .bind(url, invoice)
    .run();
  return json({ url });
}
export async function route(req, env, auth = authenticate) {
  const path = new URL(req.url).pathname,
    method = req.method;
  if (method === "POST" && path === "/api/doku") return notify(req, env);
  const owner = await auth(req, env).catch(() => null);
  if (!owner) return json({}, 401);
  if (path === "/api/drafts" && method === "POST") {
    const { title, tier, template } = await req.json();
    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 80 ||
      !allows(tier, template)
    )
      return json({}, 400);
    const id = crypto.randomUUID();
    await env.DB.prepare(
      "INSERT INTO drafts(id,owner,title,tier,version) VALUES(?,?,?,?,?)",
    )
      .bind(id, owner, title.trim(), tier, template + "@1")
      .run();
    return json({ id }, 201);
  }
  const match = path.match(
    /^\/api\/drafts\/([a-f0-9-]{36})(?:\/(cover|checkout))?$/,
  );
  if (!match) return json({}, 404);
  const draft = await env.DB.prepare(
    "SELECT id,title,tier,version FROM drafts WHERE id=? AND owner=?",
  )
    .bind(match[1], owner)
    .first();
  if (!draft) return json({}, 404);
  if (!validDesign(draft)) return json({ error: "template_not_allowed" }, 409);
  if (!match[2] && method === "GET") return json(draft);
  if (match[2] === "checkout" && method === "POST") return checkout(env, draft);
  if (match[2] === "cover") {
    const key = "private/" + draft.id + "/cover.webp";
    if (method === "PUT") {
      const length = Number(req.headers.get("Content-Length"));
      if (!Number.isInteger(length) || length < 12 || length > 2000000)
        return json({}, 413);
      const bytes = new Uint8Array(await req.arrayBuffer());
      if (
        bytes.length !== length ||
        !/^RIFF[\s\S]{4}WEBP/.test(
          new TextDecoder("latin1").decode(bytes.slice(0, 12)),
        )
      )
        return json({}, 400);
      await env.MEDIA.put(key, bytes);
      return json({ saved: true });
    }
    if (method === "GET") {
      const file = await env.MEDIA.get(key);
      return file
        ? new Response(file.body, {
            headers: {
              "Content-Type": "image/webp",
              "Cache-Control": "no-store",
              "X-Content-Type-Options": "nosniff",
            },
          })
        : json({}, 404);
    }
  }
  return json({}, 405);
}
export default {
  async fetch(req, env) {
    try {
      return await route(req, env);
    } catch (e) {
      return json({}, e instanceof SyntaxError ? 400 : 500);
    }
  },
};

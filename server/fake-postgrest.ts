// Тестэд: санах ойд ажиллах жижиг PostgREST (eq, in, is, not, gte, upsert).
import { createServer } from "node:http";

export type Tables = Record<string, Record<string, unknown>[]>;

export async function fakePostgrest(tables: Tables) {
  const server = createServer(async (req, res) => {
    let raw = "";
    for await (const c of req) raw += c;
    const u = new URL(req.url ?? "/", "http://x");
    const send = (status: number, body: unknown) => {
      res.writeHead(status, { "content-type": "application/json", "content-range": "0-0/0" });
      res.end(req.method === "HEAD" ? "" : JSON.stringify(body));
    };
    // Токен "үүрэг.id" хэлбэртэй
    if (u.pathname === "/auth/v1/user") {
      const [app_role, account_id] = String(req.headers.authorization).replace("Bearer ", "").split(".");
      return send(200, { id: "u", aud: "authenticated", app_metadata: { app_role, account_id } });
    }
    const m = /^\/rest\/v1\/(\w+)$/.exec(u.pathname);
    if (!m) return send(404, { message: "no route" });
    const rows = (tables[m[1]] ??= []);
    const match = (r: Record<string, unknown>) =>
      [...u.searchParams].every(([k, v]) => {
        if (["select", "limit", "order", "on_conflict", "columns"].includes(k)) return true;
        if (v.startsWith("eq.")) return String(r[k]) === v.slice(3);
        if (v === "is.null") return r[k] == null;
        if (v === "not.is.null") return r[k] != null;
        if (v.startsWith("gte.")) return String(r[k]) >= v.slice(4);
        if (v.startsWith("in.(")) return v.slice(4, -1).split(",").map((x) => x.replace(/^"|"$/g, "")).includes(String(r[k]));
        throw new Error(`filter ${k}=${v}`);
      });
    const one = String(req.headers.accept).includes("pgrst.object");
    if (req.method === "POST") {
      const list = [JSON.parse(raw)].flat();
      for (const row of list) {
        const pk = m[1] === "auth_attempts" ? "phone" : "id";
        const old = rows.find((r) => r[pk] === row[pk]);
        if (old) Object.assign(old, row);
        else rows.push(row);
      }
      return send(201, list);
    }
    const hit = rows.filter(match);
    if (req.method === "PATCH") for (const r of hit) Object.assign(r, JSON.parse(raw));
    if (one) return hit.length === 1 ? send(200, hit[0]) : send(406, { code: "PGRST116", details: "0 rows", message: "0 rows" });
    send(200, hit);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as { port: number };
  return { url: `http://127.0.0.1:${port}`, close: () => { server.closeAllConnections(); server.close(); } };
}

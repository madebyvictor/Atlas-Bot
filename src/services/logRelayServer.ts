import http from "node:http";
import { Client } from "discord.js";
import { config } from "../config.js";
import { sendAuditLog, LogPayload } from "./channelManager.js";

export function startLogRelayServer(client: Client) {
  const port = config.botHttpPort || 4050;

  const server = http.createServer(async (req, res) => {
    // 1. Health Endpoint
    if (req.method === "GET" && req.url === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({
        status: "ok",
        service: "Atlas Discord Log Relay",
        bot: client.user?.tag || "Offline",
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString()
      }));
      return;
    }

    // 2. Ingest Log Endpoint (POST /api/log)
    if (req.method === "POST" && req.url === "/api/log") {
      let body = "";
      req.on("data", chunk => {
        body += chunk.toString();
      });

      req.on("end", async () => {
        try {
          const authHeader = req.headers["authorization"] || "";
          const token = authHeader.replace(/^Bearer\s+/i, "");
          const data = JSON.parse(body || "{}");

          // Validate auth
          if (token !== config.botLogSecret && data.secret !== config.botLogSecret) {
            res.writeHead(401, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Unauthorized. Invalid bot log secret." }));
            return;
          }

          const service = data.service || "system";
          const payload: LogPayload = {
            service,
            level: data.level || "INFO",
            title: data.title || "System Event",
            message: data.message || "No description provided.",
            fields: Array.isArray(data.fields) ? data.fields : []
          };

          const sent = await sendAuditLog(client, payload);

          if (sent) {
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: true, timestamp: new Date().toISOString() }));
          } else {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Failed to dispatch log to Discord channel." }));
          }
        } catch (err: any) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: err.message || "Bad Request" }));
        }
      });
      return;
    }

    // Default 404
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not Found" }));
  });

  server.listen(port, "0.0.0.0", () => {
    console.log(`[PASS] Discord Log Relay Server running on http://0.0.0.0:${port}`);
  });

  return server;
}

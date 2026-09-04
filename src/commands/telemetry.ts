import { CommandContext } from "../utils/CommandContext.js";
import { createAtlasEmbed } from "../utils/embedBuilder.js";
import { config } from "../config.js";

export async function executeTelemetryCommand(ctx: CommandContext) {
  // 1. Strict Security Gating (Owner, @Founder, or Restricted Channels only)
  const isOwner = ctx.author.id === config.ownerId;
  const isFounder = ctx.hasRole(config.founderRoleId);
  const channelName = (ctx.channel as any)?.name || "";
  const isPrivateAuditChannel = Object.values(config.privateLogChannels).includes(channelName);

  if (!isOwner && !isFounder && !isPrivateAuditChannel) {
    await ctx.reply({
      content: "[ACCESS DENIED] Forensic telemetry and audit logs are restricted to the Server Owner and @Founder in private channels."
    });
    return;
  }

  await ctx.deferReply();

  try {
    const headers: Record<string, string> = {};
    if (config.powerboxMasterKey) {
      headers["Authorization"] = `Bearer ${config.powerboxMasterKey}`;
    }

    const res = await fetch(`${config.powerboxUrl}/telemetry/stats`, { headers });
    if (!res.ok) {
      throw new Error(`Gateway returned HTTP ${res.status}: ${res.statusText}`);
    }

    const data: any = await res.json();
    const globalStats = data.globalStats || {};
    const batteryStatus = data.batteryStatus || {};
    const auditLogs: any[] = data.auditLogs || [];

    const sub = (ctx.args[0] || "").toLowerCase();
    const arg1 = ctx.args[1];

    // --- Subcommand: .telemetry logs [limit] ---
    if (sub === "logs") {
      const limit = Math.min(Math.max(parseInt(arg1 || "10", 10), 1), 20);
      const selectedLogs = auditLogs.slice(0, limit);

      if (selectedLogs.length === 0) {
        await ctx.reply({ content: "[TELEMETRY] No forensic audit logs recorded." });
        return;
      }

      let desc = `**Displaying Last ${selectedLogs.length} Forensic Audit Entries:**\n\n`;
      for (const log of selectedLogs) {
        const time = log.timeFormatted || (log.timestampIST ? log.timestampIST.split(" ")[1] : "—");
        const statusTag = log.status === "SUCCESS" ? "[SUCCESS]" : log.status === "BLOCKED" ? "[BLOCKED]" : `[${log.status}]`;
        const roleTag = log.actorRole === "HEAD_DEV" ? "[ROOT]" : log.actorRole === "CONTRIBUTOR" ? "[CREW]" : "[USER]";
        desc += `• \`${time}\` **${statusTag}** **${log.event}** — ${roleTag} \`${log.operator}\`\n  ${log.summary || "No description."}\n\n`;
      }

      const embed = createAtlasEmbed(
        `[AUDIT] Forensic Audit Log Trail (${selectedLogs.length} Events)`,
        desc.trim(),
        config.colors.primary,
        "AI Powerbox • Forensic Audit Stream"
      );
      await ctx.reply({ embeds: [embed] });
      return;
    }

    // --- Subcommand: .telemetry security ---
    if (sub === "security") {
      const securityLogs = auditLogs.filter(l => 
        l.category === "SECURITY" || 
        l.event?.includes("LOGIN") || 
        l.event?.includes("AUTH") || 
        l.event?.includes("BLOCKED")
      ).slice(0, 10);

      let desc = `**Security & Authentication Audit Trail (Last ${securityLogs.length} Events):**\n\n`;
      if (securityLogs.length === 0) {
        desc += "No security incidents or login events recorded.\n";
      } else {
        for (const log of securityLogs) {
          const time = log.timeFormatted || (log.timestampIST ? log.timestampIST.split(" ")[1] : "—");
          const statusTag = log.status === "SUCCESS" ? "[OK]" : "[FAIL/BLOCKED]";
          desc += `• \`${time}\` **${statusTag}** **${log.event}** (\`${log.ip}\`)\n  ${log.summary}\n\n`;
        }
      }

      const embed = createAtlasEmbed(
        "[SECURITY] Security Audit Stream",
        desc.trim(),
        config.colors.warning,
        "AI Powerbox • Security Sentinel"
      );
      await ctx.reply({ embeds: [embed] });
      return;
    }

    // --- Subcommand: .telemetry keys ---
    if (sub === "keys") {
      const keyLogs = auditLogs.filter(l => 
        l.category === "KEY_OPS" || 
        l.event?.includes("KEY") || 
        l.event?.includes("BIN") || 
        l.event?.includes("PURGE")
      ).slice(0, 10);

      let desc = `**Key Lifecycle Operations (Last ${keyLogs.length} Events):**\n\n`;
      if (keyLogs.length === 0) {
        desc += "No key lifecycle operations recorded.\n";
      } else {
        for (const log of keyLogs) {
          const time = log.timeFormatted || (log.timestampIST ? log.timestampIST.split(" ")[1] : "—");
          desc += `• \`${time}\` **${log.event}** by \`${log.operator}\`\n  ${log.summary}\n\n`;
        }
      }

      const embed = createAtlasEmbed(
        "[KEY_OPS] Key Lifecycle Audit Stream",
        desc.trim(),
        config.colors.primary,
        "AI Powerbox • Key Fleet Operations"
      );
      await ctx.reply({ embeds: [embed] });
      return;
    }

    // --- Subcommand: .telemetry payments ---
    if (sub === "payments") {
      const paymentLogs = auditLogs.filter(l => 
        l.category === "PAYMENTS" || 
        l.event?.includes("CELL") || 
        l.event?.includes("PAYMENT") || 
        l.event?.includes("RECHARGE")
      ).slice(0, 10);

      let desc = `**Recharge & Cell Economics Trail (Last ${paymentLogs.length} Events):**\n\n`;
      if (paymentLogs.length === 0) {
        desc += "No wallet recharges or payment transactions recorded.\n";
      } else {
        for (const log of paymentLogs) {
          const time = log.timeFormatted || (log.timestampIST ? log.timestampIST.split(" ")[1] : "—");
          desc += `• \`${time}\` **${log.event}**\n  ${log.summary}\n\n`;
        }
      }

      const embed = createAtlasEmbed(
        "[PAYMENTS] Cell Economics & Wallets",
        desc.trim(),
        config.colors.success,
        "AI Powerbox • Financial Ledger Stream"
      );
      await ctx.reply({ embeds: [embed] });
      return;
    }

    // --- Default: .telemetry / .audit Overview ---
    const totalReqs = (globalStats.totalRequests || 0).toLocaleString();
    const totalTokens = (globalStats.totalTokens || 0).toLocaleString();
    const totalLogins = globalStats.totalLogins || 0;
    const failedLogins = globalStats.failedLogins || 0;
    const batteryPct = batteryStatus.overallBatteryPercentage ?? 100;
    const healthyKeys = batteryStatus.healthyKeys ?? 0;
    const totalKeys = batteryStatus.totalKeys ?? 0;

    let recentList = "";
    const recentFive = auditLogs.slice(0, 5);
    if (recentFive.length > 0) {
      for (const log of recentFive) {
        const time = log.timeFormatted || (log.timestampIST ? log.timestampIST.split(" ")[1] : "—");
        const statusTag = log.status === "SUCCESS" ? "[OK]" : `[${log.status}]`;
        recentList += `• \`${time}\` **${statusTag}** ${log.summary}\n`;
      }
    } else {
      recentList = "• No recent audit events recorded.\n";
    }

    const description = 
      `**Gateway Telemetry Status:**\n` +
      `• **Total Processed Requests:** ${totalReqs}\n` +
      `• **Token Throughput:** ${totalTokens} Tokens\n` +
      `• **Key Fleet Capacity:** ${batteryPct}% (${healthyKeys}/${totalKeys} Healthy Nodes)\n` +
      `• **Dashboard Logins:** ${totalLogins} Successful (${failedLogins} Failed)\n\n` +
      `**Recent Forensic Audit Trail (Last 5 Events):**\n` +
      `${recentList}\n` +
      `**Subcommand Filters:**\n` +
      `• \`.telemetry logs [limit]\` — Full list of recent events\n` +
      `• \`.telemetry security\` — Logins, 2FA & perimeter blocks\n` +
      `• \`.telemetry keys\` — Key lifecycle & bin operations\n` +
      `• \`.telemetry payments\` — Recharges & Cell economics\n\n` +
      `*Real-time events stream automatically to <#1545409220952850472>.*`;

    const embed = createAtlasEmbed(
      "[TELEMETRY] AI-Powerbox Forensic Audit & Telemetry",
      description,
      config.colors.primary,
      "AI Powerbox • Sovereign Telemetry Matrix"
    );

    await ctx.reply({ embeds: [embed] });
  } catch (err: any) {
    console.error("[ERROR] .telemetry command failed:", err);
    await ctx.reply({ content: `[ERROR] Failed to fetch telemetry: ${err.message}` });
  }
}

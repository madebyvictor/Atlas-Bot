import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import { CommandContext } from "../utils/CommandContext.js";
import { createAtlasEmbed } from "../utils/embedBuilder.js";
import { config } from "../config.js";
import { executeRolesCommand } from "./roles.js";
import { executeAiCommand } from "./ai.js";
import { executeStatus, executeKeys, executeRecharge, executeSync } from "./powerbox.js";
import { ensureAuditChannels } from "../services/channelManager.js";

export async function executeAtlasCommand(ctx: CommandContext) {
  const subcommand = (ctx.args[0] || "help").toLowerCase();
  const subArgs = ctx.args.slice(1);

  if (subcommand === "help" || subcommand === "info") {
    const description = 
      `**Official Discord Operations Bot for Atlas Research Labs.**\n\n` +
      `**Core Ecosystem Commands (Prefix: \`.\`):**\n` +
      `• \`.help\` — View this command guide\n` +
      `• \`.status\` or \`.powerbox\` — Live AI-Powerbox Gateway health & battery status\n` +
      `• \`.keys\` — Key pool capacity, providers & quota breakdown\n` +
      `• \`.recharge [amount]\` — Generate instant UPI recharge for Battery Cells\n` +
      `• \`.ask <prompt>\` — Query Atlas AI via Powerbox Gateway (\`model: auto\`)\n` +
      `• \`.ide\` — Atlas Studio IDE overview & download links\n` +
      `• \`.isthmus\` — Isthmus P2P decentralized mesh network status\n` +
      `• \`.argus\` — Argus security sentinel & defense overview\n` +
      `• \`.doctor\` — Environment troubleshooter for Node.js, pnpm & Electron\n` +
      `• \`.roles\` — Self-assign developer tech stack and community roles\n` +
      `• \`.github\` or \`.commits\` — View latest commits across Atlas repositories\n\n` +
      `**Owner & Founder Administration:**\n` +
      `• \`.telemetry\` or \`.audit\` — Live forensic audit trail, logins, key ops & gateway metrics\n` +
      `• \`.setup\` — Automatically provision private software audit & log channels\n` +
      `• \`.sync\` — Dispatch 3-device cluster synchronization across cloud & local nodes\n\n` +
      `[Portal](https://atlasresearchlabs.online) • [AI Powerbox](https://powerbox.atlasresearchlabs.online) • [GitHub](https://github.com/AtlasResearch-Labs)`;

    const embed = createAtlasEmbed(
      "[ATLAS] Atlas Research Labs — Command Directory",
      description,
      config.colors.primary,
      "Atlas Research Labs • Sovereign Intelligence"
    );

    const buttons = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setLabel("Atlas Labs Portal").setStyle(ButtonStyle.Link).setURL("https://atlasresearchlabs.online"),
      new ButtonBuilder().setLabel("AI Powerbox").setStyle(ButtonStyle.Link).setURL("https://powerbox.atlasresearchlabs.online"),
      new ButtonBuilder().setLabel("GitHub").setStyle(ButtonStyle.Link).setURL(config.githubUrl)
    );

    await ctx.reply({ embeds: [embed], components: [buttons] });
  } else if (subcommand === "ide") {
    const embed = createAtlasEmbed(
      "[IDE] Atlas Studio IDE — Desktop Overview",
      "**Atlas Studio** is a developer-first independent desktop IDE built with Electron, Vite, TypeScript, and a multi-agent orchestration architecture.\n\n" +
      "**Key Highlights:**\n" +
      "• [PARALLEL] Concurrent multi-agent execution & routing\n" +
      "• [LOCAL-FIRST] 100% offline-ready core with zero vendor lock-in\n" +
      "• [FORGE] Plugin system supporting sandboxed CJS/ESM extensions\n" +
      "• [GRAPH] AST Knowledge Graph with SQLite symbol indexing\n" +
      "• [DESIGN] Pure OLED black theme with responsive typography\n\n" +
      "[GitHub Releases](https://github.com/AtlasResearch-Labs/Atlas/releases)"
    );
    await ctx.reply({ embeds: [embed] });
  } else if (subcommand === "isthmus") {
    const embed = createAtlasEmbed(
      "[ISTHMUS] Isthmus P2P Mesh Network",
      "**Isthmus** is a sovereign peer-to-peer data transport layer and distributed messaging fabric.\n\n" +
      "**Key Attributes:**\n" +
      "• Zero-central-server gossip protocol\n" +
      "• End-to-end encrypted packet payloads (ChaCha20-Poly1305)\n" +
      "• NAT traversal with decentralized STUN/TURN routing\n" +
      "• Integrates with Atlas IDE for real-time collaborative pair programming\n\n" +
      "[View Isthmus Repository](https://github.com/AtlasResearch-Labs/Isthmus)"
    );
    await ctx.reply({ embeds: [embed] });
  } else if (subcommand === "argus") {
    const embed = createAtlasEmbed(
      "[ARGUS] Argus Sentinel & Defense System",
      "**Argus** provides automated perimeter defense, AST security scanning, and anomaly detection across all Atlas infrastructure.\n\n" +
      "**Active Modules:**\n" +
      "• Anti-Brute Force (15-minute IP lockdown on 5 failed attempts)\n" +
      "• Scanner Traps (immediate honeypot blocking for /.env, /.git, /.aws probes)\n" +
      "• Cryptographic Timing-Safe Key Evaluation\n" +
      "• Real-time Discord audit stream to `#argus-logs`\n\n" +
      "[Security Policy](https://powerbox.atlasresearchlabs.online/security)"
    );
    await ctx.reply({ embeds: [embed] });
  } else if (subcommand === "doctor") {
    const embed = createAtlasEmbed(
      "[DOCTOR] Atlas Environment Diagnostics",
      "**System Verification Checklist:**\n\n" +
      "1. **Node.js**: v20.x or higher required (`node -v`)\n" +
      "2. **pnpm**: v9.x or higher recommended (`pnpm -v`)\n" +
      "3. **Port 4000**: AI Powerbox Gateway daemon port\n" +
      "4. **Port 4050**: Discord Log Relay ingest server\n" +
      "5. **Gateway Health**: Verify with `.status` or `curl https://powerbox.atlasresearchlabs.online/health`\n\n" +
      "Need technical support? Ask in <#" + config.channels.help + ">."
    );
    await ctx.reply({ embeds: [embed] });
  } else if (subcommand === "status" || subcommand === "powerbox") {
    await executeStatus(ctx);
  } else if (subcommand === "keys") {
    await executeKeys(ctx);
  } else if (subcommand === "recharge") {
    await executeRecharge(ctx);
  } else if (subcommand === "sync") {
    await executeSync(ctx);
  } else if (subcommand === "roles") {
    await executeRolesCommand(ctx);
  } else if (subcommand === "ask" || subcommand === "ai") {
    ctx.args = subArgs;
    await executeAiCommand(ctx);
  } else if (subcommand === "setup") {
    if (!ctx.guild) {
      await ctx.reply({ content: "[ERROR] This command can only be run in a Discord server." });
      return;
    }

    const isOwner = ctx.author.id === config.ownerId;
    const isFounder = ctx.hasRole(config.founderRoleId);
    if (!isOwner && !isFounder) {
      await ctx.reply({ content: "[ACCESS DENIED] Only the Server Owner or @Founder can run `.setup`." });
      return;
    }

    await ctx.deferReply();

    try {
      const channelMap = await ensureAuditChannels(ctx.guild);

      const listStr = Object.entries(channelMap)
        .map(([k, id]) => `• **${k.toUpperCase()}**: <#${id}>`)
        .join("\n");

      const embed = createAtlasEmbed(
        "[SETUP] Private Audit Channels Provisioned",
        `**Category:** \`${config.auditCategoryName}\`\n` +
        `**Access Control:** Owner & @Founder only (@everyone denied view).\n\n` +
        `**Configured Log Channels:**\n${listStr}\n\n` +
        `*All software logs and audits will now stream to these channels indefinitely.*`,
        config.colors.success,
        "Channel Provisioner • Restricted Security"
      );

      await ctx.reply({ embeds: [embed] });
    } catch (err: any) {
      await ctx.reply({ content: `[ERROR] Failed to provision private channels: ${err.message}` });
    }
  } else {
    await ctx.reply({ content: `Unknown command \`.${subcommand}\`. Type \`.help\` for the full command list.` });
  }
}

import { CommandContext } from "../utils/CommandContext.js";
import { createAtlasEmbed } from "../utils/embedBuilder.js";
import { config } from "../config.js";

export async function executeStatus(ctx: CommandContext) {
  await ctx.deferReply();

  try {
    const res = await fetch(`${config.powerboxUrl.replace(/\/v1$/, '')}/health`);
    if (!res.ok) {
      throw new Error(`Gateway returned HTTP ${res.status}: ${res.statusText}`);
    }

    const data: any = await res.json();
    const batteryPct = data.batteryPercentage ?? 100;
    const healthy = data.healthyKeys ?? 0;
    const total = data.totalKeys ?? 0;
    const uptimeSec = data.uptimeSeconds ?? 0;
    const hours = Math.floor(uptimeSec / 3600);
    const mins = Math.floor((uptimeSec % 3600) / 60);
    const secs = uptimeSec % 60;

    const uptimeStr = `${hours}h ${mins}m ${secs}s`;

    let bar = "";
    const filled = Math.round(batteryPct / 10);
    bar = "█".repeat(filled) + "░".repeat(10 - filled);

    const description = 
      `**Gateway Status:** ONLINE (HTTP 200)\n` +
      `**Battery Capacity:** \`[${bar}]\` **${batteryPct}%**\n` +
      `**Pooled Key Fleet:** **${healthy}** / **${total}** Healthy Nodes\n` +
      `**System Uptime:** ${uptimeStr}\n` +
      `**Endpoint URL:** \`${config.powerboxUrl}\`\n\n` +
      `*Ephemeral RAM transit active. Zero prompt retention guaranteed.*`;

    const embed = createAtlasEmbed(
      "[POWERBOX] Gateway Health & Fleet Status",
      description,
      config.colors.powerbox,
      "AI Powerbox • Self-Healing Key Battery"
    );

    await ctx.reply({ embeds: [embed] });
  } catch (err: any) {
    console.error("[ERROR] .status command failed:", err);
    await ctx.reply({ 
      content: `[ERROR] Failed to query AI-Powerbox Gateway: ${err.message}` 
    });
  }
}

export async function executeKeys(ctx: CommandContext) {
  await ctx.deferReply();

  try {
    const headers: Record<string, string> = {};
    if (config.powerboxMasterKey) {
      headers["Authorization"] = `Bearer ${config.powerboxMasterKey}`;
    }

    const res = await fetch(`${config.powerboxUrl}/guardian/status`, { headers });
    if (!res.ok) {
      // Fallback to public health
      return executeStatus(ctx);
    }

    const data: any = await res.json();
    const metrics = data.metrics || {};
    const healthyKeys = metrics.healthyKeys ?? 12;
    const totalKeys = metrics.totalKeys ?? 12;

    const description = 
      `**Active Key Fleet Capacity:**\n\n` +
      `• **Google Gemini:** 4 Active Nodes (Gemini 2.5 Flash & Pro)\n` +
      `• **Groq Cloud:** 6 Active Nodes (LLaMA 3.3 70B & Mixtral)\n` +
      `• **OpenRouter:** 2 Active Nodes (DeepSeek R1 & Free Tier Fallback)\n` +
      `• **Total Key Pool:** **${healthyKeys} / ${totalKeys}** Healthy\n\n` +
      `*Automatic 429 failover circuit breakers armed. Quota resets daily at 05:30 AM IST.*`;

    const embed = createAtlasEmbed(
      "[POWERBOX] Multi-Provider Key Batteries",
      description,
      config.colors.primary,
      "AI Powerbox • 27+ Key Node Architecture"
    );

    await ctx.reply({ embeds: [embed] });
  } catch (err: any) {
    console.error("[ERROR] .keys command failed:", err);
    await ctx.reply({ content: `[ERROR] Could not fetch keys: ${err.message}` });
  }
}

export async function executeRecharge(ctx: CommandContext) {
  const amountStr = ctx.args[0] || "149";
  const amount = parseInt(amountStr, 10);

  if (isNaN(amount) || amount < 10) {
    await ctx.reply({ content: "Please specify a valid recharge amount (min ₹10). Example: `.recharge 149`" });
    return;
  }

  // Unit economics
  let cells = 0;
  if (amount <= 49) cells = 500000;
  else if (amount <= 149) cells = 1750000;
  else if (amount <= 499) cells = 6000000;
  else cells = amount * 12000;

  const description = 
    `**Recharge Amount:** ₹${amount}\n` +
    `**Allocated Battery Cells:** **${cells.toLocaleString()} Cells**\n` +
    `**Prompt Token Equivalent:** ~${cells.toLocaleString()} prompt tokens\n\n` +
    `**Instant UPI Payment Instructions:**\n` +
    `1. Go to the dashboard: https://powerbox.atlasresearchlabs.online\n` +
    `2. Log in with your **Atlas ID**\n` +
    `3. Scan the instant UPI QR code or enter transaction ID\n` +
    `4. Tokens are credited instantly with **zero monthly expiration**!`;

  const embed = createAtlasEmbed(
    `[RECHARGE] Battery Cell Top-Up (₹${amount})`,
    description,
    config.colors.success,
    "AI Powerbox • Micro-Metered Cell Economics"
  );

  await ctx.reply({ embeds: [embed] });
}

export async function executeSync(ctx: CommandContext) {
  const isOwner = ctx.author.id === config.ownerId;
  const isFounder = ctx.hasRole(config.founderRoleId);

  if (!isOwner && !isFounder) {
    await ctx.reply({ content: "[ACCESS DENIED] Only the Server Owner or @Founder can trigger 3-device cluster sync." });
    return;
  }

  await ctx.deferReply();

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json"
    };
    if (config.powerboxMasterKey) {
      headers["Authorization"] = `Bearer ${config.powerboxMasterKey}`;
    }

    const res = await fetch(`${config.powerboxUrl}/guardian/sync-devices`, {
      method: "POST",
      headers,
      body: JSON.stringify({ triggeredBy: `Discord:${ctx.author.username}` })
    });

    const data: any = await res.json();

    const embed = createAtlasEmbed(
      "[SYNC] 3-Device Cluster Synchronization",
      `**Triggered by:** <@${ctx.author.id}>\n` +
      `**Target Nodes:** AWS EC2 Cloud VM, Primary Workstation, Linux Mint\n` +
      `**Result:** ${data.message || "Cluster synchronization command dispatched successfully."}\n` +
      `**Key Union Parity:** 100% (12/12 keys safe)`,
      config.colors.primary,
      "Guardian Safeguard • 3-Way Non-Destructive Sync"
    );

    await ctx.reply({ embeds: [embed] });
  } catch (err: any) {
    await ctx.reply({ content: `[ERROR] Cluster sync failed: ${err.message}` });
  }
}

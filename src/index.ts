import { Client, GatewayIntentBits, Events, ActivityType } from "discord.js";
import { config } from "./config.js";
import { executeAtlasCommand } from "./commands/atlas.js";
import { executeRolesCommand, handleRoleButton } from "./commands/roles.js";
import { executeAiCommand } from "./commands/ai.js";
import { executeGithubCommand } from "./commands/githubCommand.js";
import { executeStatus, executeKeys, executeRecharge, executeSync } from "./commands/powerbox.js";
import { executeTelemetryCommand } from "./commands/telemetry.js";
import { startGitHubWatcher } from "./services/githubWatcher.js";
import { ensureAuditChannels } from "./services/channelManager.js";
import { startLogRelayServer } from "./services/logRelayServer.js";
import { CommandContext } from "./utils/CommandContext.js";
import { handleGuildMemberAdd } from "./events/guildMemberAdd.js";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

client.once(Events.ClientReady, async (c) => {
  console.log(`[PASS] Atlas Discord Bot is online and logged in as ${c.user.tag}!`);

  // Activity status with dot prefix
  client.user?.setActivity(".help | Atlas Research Labs", { 
    type: ActivityType.Watching 
  });
  
  // Start background live GitHub commit and release poller
  startGitHubWatcher(client, 60_000);

  // Start internal HTTP log relay server on port 4050
  startLogRelayServer(client);

  // Automatically ensure private audit and log channels in all connected guilds
  for (const guild of client.guilds.cache.values()) {
    try {
      await ensureAuditChannels(guild);
    } catch (err: any) {
      console.error(`[ERROR] Failed to ensure audit channels for ${guild.name}:`, err.message || err);
    }
  }
});

// Interaction Handler (Only Button interactions for role self-assignment)
client.on(Events.InteractionCreate, async (interaction) => {
  if (interaction.isButton()) {
    try {
      await handleRoleButton(interaction);
    } catch (error) {
      console.error("[ERROR] Button interaction failed:", error);
    }
    return;
  }

  // Gracefully notify any clients with cached slash commands
  if (interaction.isChatInputCommand()) {
    try {
      await interaction.reply({
        content: "[NOTICE] Slash commands are deprecated. Please use prefix commands with dot (.) instead, e.g. `.help`, `.status`, `.keys`.",
        ephemeral: true
      });
    } catch {
      // Ignore
    }
  }
});

// Single Prefix Command Handler: strictly '.' (dot)
client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return;

  const content = message.content.trim();
  // Strictly dot prefix. Ignore ellipses like '...' or '..'
  if (!content.startsWith(".") || content.startsWith("..")) return;

  const rawWithoutPrefix = content.slice(1).trim();
  if (!rawWithoutPrefix) return;

  const parts = rawWithoutPrefix.split(/\s+/);
  const commandName = parts[0].toLowerCase();
  const args = parts.slice(1);

  const ctx = new CommandContext({ message, args });

  try {
    switch (commandName) {
      case "help":
      case "info":
        await executeAtlasCommand(new CommandContext({ message, args: ["help", ...args] }));
        break;

      case "status":
      case "powerbox":
        await executeStatus(ctx);
        break;

      case "keys":
        await executeKeys(ctx);
        break;

      case "recharge":
        await executeRecharge(ctx);
        break;

      case "sync":
        await executeSync(ctx);
        break;

      case "telemetry":
      case "audit":
        await executeTelemetryCommand(ctx);
        break;

      case "ask":
      case "ai":
        await executeAiCommand(ctx);
        break;

      case "ide":
      case "isthmus":
      case "argus":
      case "doctor":
      case "setup":
        await executeAtlasCommand(new CommandContext({ message, args: [commandName, ...args] }));
        break;

      case "roles":
        await executeRolesCommand(ctx);
        break;

      case "github":
      case "commits":
      case "changes":
        await executeGithubCommand(ctx);
        break;

      case "atlas":
        await executeAtlasCommand(ctx);
        break;

      default:
        // Ignore random dotted strings unless recognized
        break;
    }
  } catch (error: any) {
    console.error(`[ERROR] Prefix command .${commandName} failed:`, error);
    await message.reply("[ERROR] There was an error executing this command!").catch(() => {});
  }
});

client.on(Events.GuildMemberAdd, async (member) => {
  try {
    await handleGuildMemberAdd(member);
  } catch (error) {
    console.error(`[ERROR] Welcome event failed for ${member.displayName}:`, error);
  }
});

if (!config.token) {
  console.error("[ERROR] DISCORD_TOKEN is missing in .env! Please configure your token.");
  process.exit(1);
}

client.login(config.token);

import { 
  Client, 
  Guild, 
  ChannelType, 
  PermissionFlagsBits, 
  TextChannel, 
  CategoryChannel,
  EmbedBuilder,
  OverwriteType 
} from "discord.js";
import { config } from "../config.js";

export interface LogPayload {
  service: "powerbox" | "isthmus" | "argus" | "ide" | "system";
  level?: "INFO" | "WARN" | "ERROR" | "CRITICAL" | "RECOVERY";
  title: string;
  message: string;
  fields?: Array<{ name: string; value: string; inline?: boolean }>;
}

let cachedChannels: Record<string, string> = {};

export async function ensureAuditChannels(guild: Guild): Promise<Record<string, string>> {
  console.log(`[CHANNELS] Verifying private audit channels for guild: ${guild.name}...`);

  // 1. Find or create the restricted category
  let category = guild.channels.cache.find(
    c => c.type === ChannelType.GuildCategory && c.name.toUpperCase() === config.auditCategoryName.toUpperCase()
  ) as CategoryChannel | undefined;

  const permissionOverwrites: any[] = [
    {
      id: guild.id, // @everyone role
      type: OverwriteType.Role,
      deny: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory]
    },
    {
      id: guild.ownerId, // Server Owner
      type: OverwriteType.Member,
      allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory]
    },
    {
      id: guild.client.user.id, // The Bot
      type: OverwriteType.Member,
      allow: [
        PermissionFlagsBits.ViewChannel, 
        PermissionFlagsBits.SendMessages, 
        PermissionFlagsBits.EmbedLinks,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.ReadMessageHistory
      ]
    }
  ];

  if (config.founderRoleId) {
    permissionOverwrites.push({
      id: config.founderRoleId,
      type: OverwriteType.Role,
      allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory]
    });
  }

  if (!category) {
    category = await guild.channels.create({
      name: config.auditCategoryName,
      type: ChannelType.GuildCategory,
      permissionOverwrites
    });
    console.log(`[PASS] Created private audit category: ${category.name} (${category.id})`);
  }

  // 2. Ensure each dedicated software log channel exists
  const channelMap: Record<string, string> = {};

  for (const [key, channelName] of Object.entries(config.privateLogChannels)) {
    let textChannel = guild.channels.cache.find(
      c => c.type === ChannelType.GuildText && c.name === channelName
    ) as TextChannel | undefined;

    if (!textChannel) {
      textChannel = await guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        parent: category.id,
        topic: `Private audit stream for ${key.toUpperCase()} • Atlas Research Labs`,
        permissionOverwrites
      });
      console.log(`[PASS] Created private log channel: #${channelName} (${textChannel.id})`);
    }

    channelMap[key] = textChannel.id;
  }

  cachedChannels = channelMap;
  return channelMap;
}

export async function sendAuditLog(client: Client, payload: LogPayload): Promise<boolean> {
  try {
    const guild = client.guilds.cache.get(config.guildId) || client.guilds.cache.first();
    if (!guild) {
      console.error("[ERROR] No guild found for sending audit log.");
      return false;
    }

    let channelId = cachedChannels[payload.service];
    if (!channelId) {
      const refreshed = await ensureAuditChannels(guild);
      channelId = refreshed[payload.service] || refreshed.system;
    }

    const channel = (guild.channels.cache.get(channelId) || await guild.channels.fetch(channelId)) as TextChannel;
    if (!channel || !channel.isTextBased()) {
      console.error(`[ERROR] Log channel not found for service: ${payload.service}`);
      return false;
    }

    const severity = payload.level || "INFO";
    const colorMap: Record<string, number> = {
      INFO: config.colors.primary,
      RECOVERY: config.colors.success,
      WARN: config.colors.warning,
      ERROR: config.colors.error,
      CRITICAL: config.colors.error
    };

    const embed = new EmbedBuilder()
      .setTitle(`[${severity}] [${payload.service.toUpperCase()}] ${payload.title}`)
      .setDescription(payload.message)
      .setColor(colorMap[severity] || config.colors.primary)
      .setTimestamp()
      .setFooter({
        text: `Atlas Research Labs • ${payload.service.toUpperCase()} Ingest Stream`
      });

    if (payload.fields && payload.fields.length > 0) {
      embed.addFields(payload.fields);
    }

    await channel.send({ embeds: [embed] });
    return true;
  } catch (err: any) {
    console.error("[ERROR] Failed to send audit log:", err.message || err);
    return false;
  }
}

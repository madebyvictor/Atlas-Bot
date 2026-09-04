import dotenv from "dotenv";
dotenv.config();

export const PREFIX = ".";

export const config = {
  prefix: PREFIX,
  token: process.env.DISCORD_TOKEN || "",
  clientId: process.env.CLIENT_ID || "",
  guildId: process.env.GUILD_ID || "1531378981805232128",
  ownerId: "771611262022844427",
  founderRoleId: "1531383947206988018",
  githubUrl: process.env.GITHUB_REPO_URL || "https://github.com/AtlasResearch-Labs/Atlas",
  
  // AI Powerbox Gateway Integration
  powerboxUrl: process.env.POWERBOX_API_URL || "https://powerbox.atlasresearchlabs.online/v1",
  powerboxMasterKey: process.env.POWERBOX_MASTER_KEY || "",

  // Internal Log Relay Server
  botHttpPort: parseInt(process.env.BOT_HTTP_PORT || "4050", 10),
  botLogSecret: process.env.BOT_LOG_SECRET || "atlas_secret_log_relay_2026",

  // Private Category & Log Channels (Owner & Founder Only)
  auditCategoryName: "RESTRICTED AUDIT & LOGS",
  privateLogChannels: {
    powerbox: "powerbox-logs",
    isthmus: "isthmus-logs",
    argus: "argus-logs",
    ide: "atlas-ide-logs",
    system: "system-audit"
  },

  // Public Channels Mapped on Discord
  channels: {
    welcome: process.env.WELCOME_CHANNEL_ID || "1531385523850182907",
    announcements: process.env.ANNOUNCEMENTS_CHANNEL_ID || "1531385700803674223",
    aboutUs: "1531387160429592637",
    rules: "1531387240918552709",
    general: "1531386185434267749",
    botCommands: "1531400738058539209",
    help: "1531390768130953286",
    bugReport: "1531390649696260298",
    githubFeed: "1531390393776738504",
    changelog: "1531390453079998534",
    devLog: "1531390211223851040",
    pluginShowcase: "1531394730137620591"
  },

  // Color Tokens (Industrial Modern)
  colors: {
    primary: 0x38bdf8, // Sky Blue / Atlas Accent
    success: 0x22c55e, // Green
    warning: 0xf59e0b, // Amber
    error: 0xef4444,   // Red
    dark: 0x0a0a0a,    // OLED Dark
    powerbox: 0x10b981 // Emerald for Powerbox
  }
};

import { REST, Routes } from "discord.js";
import { config } from "./config.js";

const rest = new REST({ version: "10" }).setToken(config.token);

export async function clearAllSlashCommands() {
  if (!config.token || !config.clientId) {
    console.error("[FAIL] DISCORD_TOKEN and CLIENT_ID are required to clear slash commands.");
    return;
  }

  try {
    console.log("[INFO] De-registering all slash commands from Discord...");

    // 1. Clear guild slash commands
    if (config.guildId) {
      await rest.put(
        Routes.applicationGuildCommands(config.clientId, config.guildId),
        { body: [] }
      );
      console.log(`[PASS] Cleared all guild slash commands for server (${config.guildId}).`);
    }

    // 2. Clear global slash commands
    await rest.put(
      Routes.applicationCommands(config.clientId),
      { body: [] }
    );
    console.log("[PASS] Cleared all global slash commands.");
    console.log("[PASS] Discord UI is now 100% clean of slash commands. All commands use prefix: '.'");
  } catch (error: any) {
    console.error("[ERROR] Failed to clear slash commands:", error.message || error);
  }
}

// Allow direct execution
if (process.argv[1]?.includes("clearSlashCommands")) {
  clearAllSlashCommands().then(() => process.exit(0));
}

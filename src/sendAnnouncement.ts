import { Client, GatewayIntentBits, TextChannel, EmbedBuilder } from "discord.js";
import dotenv from "dotenv";
import { config } from "./config.js";

dotenv.config();

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error("[FAIL] DISCORD_TOKEN is missing in .env");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages]
});

client.once("ready", async () => {
  console.log(`[PASS] Logged in as ${client.user?.tag}`);

  const channelId = config.channels.announcements; // 1531385700803674223
  const channel = (await client.channels.fetch(channelId)) as TextChannel;

  if (!channel) {
    console.error(`[FAIL] Could not find announcement channel with ID ${channelId}`);
    process.exit(1);
  }

  const releaseUrl = "https://github.com/Eren-Jaeger-DEV/Atlas/releases/tag/v0.1.0";

  const embed = new EmbedBuilder()
    .setTitle("[RELEASE] Atlas Studio v0.1.0 Official Desktop Release")
    .setDescription(
      "**Atlas Studio is officially released for Windows, Linux, and macOS!**\n\n" +
      "**[DIRECT DOWNLOAD LINKS]**\n" +
      "• **Windows 10/11 (.exe)**: [Download Installer (172 MB)](https://github.com/Eren-Jaeger-DEV/Atlas/releases/download/v0.1.0/atlas-studio_0.1.0_x64.exe)\n" +
      "• **Linux (.deb)**: [Download Package (164 MB)](https://github.com/Eren-Jaeger-DEV/Atlas/releases/download/v0.1.0/atlas-studio_0.1.0_amd64.deb)\n" +
      "• **Linux (.AppImage)**: [Download Universal (221 MB)](https://github.com/Eren-Jaeger-DEV/Atlas/releases/download/v0.1.0/atlas-studio_0.1.0_x86_64.AppImage)\n" +
      "• **macOS (.dmg)**: [Download Apple Package (212 MB)](https://github.com/Eren-Jaeger-DEV/Atlas/releases/download/v0.1.0/atlas-studio_0.1.0_arm64.dmg)\n" +
      "• **GitHub Release Page**: [View All Assets] (" + releaseUrl + ")\n\n" +
      "**[CORE FEATURES & HIGHLIGHTS]**\n" +
      "• **Lightning Fast IDE Core**: Independent zero-AI editor core with instant dark splash boot (<10ms paint).\n" +
      "• **Unprivileged AI Agent Runtime**: Integrated Google Antigravity & multi-agent router (`[CODER]`, `[TESTER]`, `[REVIEWER]`).\n" +
      "• **Atlas Forge Plugin SDK**: Dynamic extension marketplace, sandboxed permissions, and Monaco LSP.\n" +
      "• **Visual Workbench**: Built-in DAG Workflow Builder, Multi-Diff Batch Reviewer, and Prompt Studio.\n\n" +
      "**[COMMUNITY & SUPPORT CHANNELS]**\n" +
      "• **Found Bugs or Issues?** Post in <#" + config.channels.bugReport + ">\n" +
      "• **Need Setup Help?** Ask in <#" + config.channels.help + ">\n" +
      "• **Share Feedback & Experience**: Chat in <#" + config.channels.general + ">\n" +
      "• **Showcase Plugins & Extensions**: Share in <#" + config.channels.pluginShowcase + ">\n\n" +
      "[View Source Code & Release Notes] (" + releaseUrl + ")"
    )
    .setColor(config.colors.primary)
    .setTimestamp()
    .setFooter({
      text: "Atlas Studio • The Developer-First Independent IDE",
      iconURL: "https://raw.githubusercontent.com/Eren-Jaeger-DEV/Atlas/main/apps/editor/src/assets/logo.png"
    });

  await channel.send({
    content: "@everyone **Atlas Studio v0.1.0 is now live! Download the desktop app below:**",
    embeds: [embed]
  });

  console.log("[PASS] Announcement posted successfully to Discord #announcements!");
  client.destroy();
  process.exit(0);
});

client.login(token);

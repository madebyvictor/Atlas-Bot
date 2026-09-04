import { EmbedBuilder } from "discord.js";
import { config } from "../config.js";

export function createAtlasEmbed(
  title: string,
  description: string,
  color: number = config.colors.primary,
  footerText: string = "Atlas Research Labs • Unified Ecosystem"
) {
  return new EmbedBuilder()
    .setTitle(title)
    .setDescription(description)
    .setColor(color)
    .setTimestamp()
    .setFooter({
      text: footerText
    });
}

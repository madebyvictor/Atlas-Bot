import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import { CommandContext } from "../utils/CommandContext.js";
import { createAtlasEmbed } from "../utils/embedBuilder.js";
import { config } from "../config.js";

const ROLE_DEFINITIONS = [
  { id: "role_ts", label: "TypeScript Dev", code: "[TS]", color: 0x3178c6 },
  { id: "role_python", label: "Python Dev", code: "[PY]", color: 0xf7c844 },
  { id: "role_rust", label: "Rust Dev", code: "[RS]", color: 0xdea584 },
  { id: "role_cpp", label: "C++ Dev", code: "[CPP]", color: 0xf34b7d },
  { id: "role_ai", label: "AI / ML Engineer", code: "[AI]", color: 0xa855f7 },
  { id: "role_tester", label: "Atlas Beta Tester", code: "[TESTER]", color: 0x38bdf8 }
];

export async function executeRolesCommand(ctx: CommandContext) {
  if (!ctx.guild) {
    await ctx.reply({ content: "This command can only be used inside the Atlas Research Labs server." });
    return;
  }

  const embed = createAtlasEmbed(
    "[ROLES] Tech Stack & Community Role Selector",
    "Select buttons below to toggle developer roles on your profile:\n\n" +
    "• `[TS]` **TypeScript Dev**\n" +
    "• `[PY]` **Python Dev**\n" +
    "• `[RS]` **Rust Dev**\n" +
    "• `[CPP]` **C++ Dev**\n" +
    "• `[AI]` **AI / ML Engineer**\n" +
    "• `[TESTER]` **Atlas Beta Tester**",
    config.colors.primary,
    "Atlas Community • Self-Assignable Roles"
  );

  const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("role_ts").setLabel("[TS] TypeScript").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("role_python").setLabel("[PY] Python").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("role_rust").setLabel("[RS] Rust").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("role_cpp").setLabel("[CPP] C++").setStyle(ButtonStyle.Danger)
  );

  const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("role_ai").setLabel("[AI] AI Engineer").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("role_tester").setLabel("[TESTER] Beta Tester").setStyle(ButtonStyle.Success)
  );

  await ctx.reply({ embeds: [embed], components: [row1, row2] });
}

export async function handleRoleButton(interaction: any) {
  if (!interaction.isButton() || !interaction.guild) return;

  const roleDef = ROLE_DEFINITIONS.find(r => r.id === interaction.customId);
  if (!roleDef) return;

  await interaction.deferReply({ ephemeral: true });

  try {
    let role = interaction.guild.roles.cache.find((r: any) => r.name === roleDef.label);
    if (!role) {
      role = await interaction.guild.roles.create({
        name: roleDef.label,
        color: roleDef.color,
        reason: "Atlas Bot Self-Assignable Tech Role"
      });
    }

    const member = await interaction.guild.members.fetch(interaction.user.id);
    if (member.roles.cache.has(role.id)) {
      await member.roles.remove(role);
      await interaction.followUp({ content: `Removed **${roleDef.label}** from your profile.`, ephemeral: true });
    } else {
      await member.roles.add(role);
      await interaction.followUp({ content: `Assigned **${roleDef.label}** to your profile.`, ephemeral: true });
    }
  } catch (err: any) {
    console.error("[ERROR] Role toggle failed:", err);
    await interaction.followUp({ content: `Failed to update role: ${err.message}`, ephemeral: true });
  }
}

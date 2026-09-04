import { CommandContext } from "../utils/CommandContext.js";
import { createAtlasEmbed } from "../utils/embedBuilder.js";
import { config } from "../config.js";

export async function executeAiCommand(ctx: CommandContext) {
  const prompt = ctx.args.join(" ").trim();

  if (!prompt) {
    await ctx.reply({ 
      content: "Please provide a question or prompt. Example: `.ask How does ephemeral RAM transit work in AI Powerbox?`" 
    });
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

    const response = await fetch(`${config.powerboxUrl}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: "auto",
        messages: [
          {
            role: "system",
            content: "You are Atlas AI, the intelligent sovereign assistant for the Atlas Research Labs ecosystem (AI Powerbox, Atlas IDE, Isthmus P2P Mesh, Argus Sentinel). Provide direct, technically precise, and concise answers. Strictly follow the Zero-Emoji Policy and NEVER use emojis."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1024
      })
    });

    if (!response.ok) {
      throw new Error(`AI Gateway error (${response.status}): ${response.statusText}`);
    }

    const data: any = await response.json();
    let replyText = data.choices?.[0]?.message?.content || "No completion returned from gateway.";
    const usedModel = data.model || "auto";

    // Truncate to Discord limit if necessary
    if (replyText.length > 3900) {
      replyText = replyText.substring(0, 3900) + "\n...[Truncated]";
    }

    const embed = createAtlasEmbed(
      `[AI] Atlas Intelligent Assistant (${usedModel})`,
      `**Query:** *${prompt}*\n\n${replyText}`,
      config.colors.primary,
      "AI Powerbox Gateway • Smart Routed via Ephemeral RAM"
    );

    await ctx.reply({ embeds: [embed] });
  } catch (err: any) {
    console.error("[ERROR] .ask command failed:", err);
    await ctx.reply({ 
      content: `[ERROR] Failed to query AI Powerbox Gateway: ${err.message}` 
    });
  }
}

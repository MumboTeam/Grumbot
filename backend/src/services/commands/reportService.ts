import {
  EmbedBuilder,
  ModalBuilder,
  MessageContextMenuCommandInteraction,
  TextInputBuilder,
  TextInputStyle,
  LabelBuilder,
  ModalSubmitInteraction,
  DiscordAPIError,
  MessageFlags,
  TextChannel,
} from "discord.js";
import config from "../../config.js";
import { logger } from "../../utils/logger.js";

const submitControllers = new Map<string, AbortController>();

export async function executeReport(
  interaction: MessageContextMenuCommandInteraction,
) {
  const message = interaction.targetMessage;

  const modal = new ModalBuilder()
    .setCustomId("report")
    .setTitle("Report a Message");

  const AddedContextInput = new TextInputBuilder()
    .setCustomId("context")
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(false);

  const AddedContextLabel = new LabelBuilder()
    .setLabel("Why are you reporting this? (Optional)")
    .setTextInputComponent(AddedContextInput);

  modal.addLabelComponents(AddedContextLabel);

  await interaction.showModal(modal);

  const existingController = submitControllers.get(interaction.user.id);
  if (existingController) {
    existingController.abort();
  }
  const controller = new AbortController();
  submitControllers.set(interaction.user.id, controller);

  // Wait for submission
  const filter = (i: ModalSubmitInteraction) =>
    i.customId === "report" && i.user.id === interaction.user.id;

  try {
    const abortPromise = new Promise<never>((_, reject) => {
      controller.signal.addEventListener("abort", () => {
        reject(new Error("AbortError"));
      });
    });

    const submitted = (await Promise.race([
      interaction.awaitModalSubmit({
        time: 5 * 60 * 1000,
        filter,
      }),
      abortPromise,
    ])) as ModalSubmitInteraction;

    const addedContext = submitted.fields.getTextInputValue("context");

    const reportChannel = (await interaction.client.channels.fetch(
      config.reportChannelId,
    )) as TextChannel;

    const beforeMessages = await message.channel.messages
      .fetch({ before: message.id, limit: 1 })
      .catch(() => null);
    const previousMessage = beforeMessages?.first();

    const links = [
      `[Jump to Message](${message.url})`,
      previousMessage
        ? `[Jump to Previous Message](${previousMessage.url})`
        : null,
    ]
      .filter(Boolean)
      .join(" • ");

    const attachmentLinks = message.attachments
      .map((att) => `[${att.name || "Attachment"}](${att.url})`)
      .join("\n");

    const truncatedMessage =
      message.content.length > 3000
        ? `${message.content.slice(0, 3000)}...`
        : message.content;

    const messageContent =
      [truncatedMessage, attachmentLinks].filter(Boolean).join("\n") ||
      "*No content*";

    const report = [
      `**User:** ${message.author?.username} (${message.author?.id})`,
      `**Message:**\n${messageContent}`,
      ...(addedContext ? [`**Added Context:**\n${addedContext}`] : []),
      "",
      links,
    ].join("\n");

    const sentMessage = await reportChannel.send({
      content: `<@&${config.permissions.moderator}>`,
      embeds: [
        new EmbedBuilder()
          .setColor(parseInt(config.colors.primary))
          .setTitle("Message Report")
          .setDescription(report),
      ],
      allowedMentions: { roles: [config.permissions.moderator] },
    });

    const embed = new EmbedBuilder()
      .setColor(parseInt(config.colors.primary))
      .setTitle("<:succeed:1420296192302121001> Report Submitted")
      .setDescription(report);

    await submitted.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  } catch (err) {
    if ((err as Error).message === "AbortError") {
      // Command was run a second time
    } else if ((err as DiscordAPIError).code === 10016) {
      // Timeout
    } else {
      logger.error(`/${interaction.commandName} - Error:`, err);
    }
  } finally {
    if (submitControllers.get(interaction.user.id) === controller) {
      submitControllers.delete(interaction.user.id);
    }
  }
}

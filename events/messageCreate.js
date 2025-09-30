const { Events } = require("discord.js");
const { IDS } = require("../utils/constants");
const Case = require("../models/case");

module.exports = {
  name: Events.MessageCreate,
  async execute(message) {
    if (
      message.channelId != IDS.NOTEBOOK_CHANNEL ||
      message.author.id == message.client.user.id
    ) {
      return;
    }

    const note = `\nNote: ${message.content}`;
    await message.delete();

    if (message.reference) {
      const replied = await message.channel.messages.fetch(
        message.reference.messageId
      );

      if (replied.author.id == message.client.user.id) {
        const caseInfo = await Case.findOne({
          where: { notebook: replied.id },
        });

        await caseInfo.update({ reason: caseInfo.reason + note });
        replied.edit(replied.content + note);
      }
    } else {
      const notebook = message.client.channels.cache.get(IDS.NOTEBOOK_CHANNEL);
      const messages = await notebook.messages.fetch({ limit: 10 });
      const lastBotMessage = messages
        .filter((msg) => msg.author.id === message.client.user.id)
        .first();

      if (lastBotMessage) {
        const caseInfo = await Case.findOne({
          where: { notebook: lastBotMessage.id },
        });

        await caseInfo.update({ reason: caseInfo.reason + note });
        await lastBotMessage.edit(lastBotMessage.content + note);
      }
    }
  },
};

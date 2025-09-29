const { Events } = require("discord.js");
const { IDS } = require("../utils/constants");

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

    // if (message.reference) {
    //   const referencedMessage = await message.channel.messages.fetch(message.reference.messageId);
    //   if (referencedMessage.author.id == message.client.user.id) {
    //     const
    //   }
    // }

    const notebook = message.client.channels.cache.get(IDS.NOTEBOOK_CHANNEL);
    const messages = await notebook.messages.fetch({ limit: 10 });
    const lastBotMessage = messages
      .filter((msg) => msg.author.id === message.client.user.id)
      .first();

    if (lastBotMessage) {
      await lastBotMessage.edit(lastBotMessage.content + note);
    }
  },
};

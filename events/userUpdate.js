const { Events } = require("discord.js");
const { Member } = require("../models");

module.exports = {
  name: Events.UserUpdate,
  async execute(oldUser, newUser) {
    if (newUser.bot) return;

    const dbMember = await Member.findOne({
      where: { id: newUser.id },
    });

    if (dbMember) {
      await dbMember.update({
        username: newUser.username,
        avatar: newUser.displayAvatarURL(),
      });
    }
  },
};

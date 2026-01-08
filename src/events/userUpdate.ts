import { Events, User, PartialUser } from "discord.js";
import db from "../models/index.js";

const { Member } = db;

export default {
  name: Events.UserUpdate,
  async execute(oldUser: User | PartialUser, newUser: User) {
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

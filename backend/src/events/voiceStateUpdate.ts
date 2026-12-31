import { Events, VoiceState } from "discord.js";
import config from "../config.js";
import { handleVoiceStateUpdate } from "../services/activityStats.js";

export default {
  name: Events.VoiceStateUpdate,
  // index.ts chains .catch() on event.execute, so this must stay async
  async execute(oldState: VoiceState, newState: VoiceState) {
    if (newState.guild.id !== config.guildId) return;
    if ((newState.member ?? oldState.member)?.user.bot) return;

    handleVoiceStateUpdate(oldState, newState);
  },
};

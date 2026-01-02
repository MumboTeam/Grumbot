import { Client, TextChannel } from "discord.js";
import config from "../config/index.js";

export default async function notebook(
  client: Client,
  username: string,
  id: string,
  accountType: string,
  mcName: string,
  mcId: string,
  action: string,
  length: string | null = null,
  reason: string
) {
  const notebook = client.channels.cache.get(
    config.mcNotebookChannelId
  ) as TextChannel;

  const content = `Discord - ${username} - ${id}\n${accountType} - ${mcName} - ${mcId}\n${action}${
    length ? ` - ${length}` : ""
  } - ${reason}`;

  const message = await notebook.send(content).then((message) => {
    return message;
  });

  return message;
}

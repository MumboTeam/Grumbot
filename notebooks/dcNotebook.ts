import { Client, TextChannel } from "discord.js";
import config from "../config/index.js";

export default async function notebook(
  client: Client,
  username: string,
  id: string,
  action: string,
  reason: string,
  length: string | null = null
) {
  const notebook = client.channels.cache.get(
    config.notebookChannelId
  ) as TextChannel;

  const content = `${username} - ${id} - ${action}${
    length ? ` - ${length}` : ""
  } - ${reason}`;

  const message = await notebook.send(content).then((message) => {
    return message;
  });

  return message;
}

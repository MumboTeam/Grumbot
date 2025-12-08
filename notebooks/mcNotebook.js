const config = require("../config");

async function notebook(
  client,
  username,
  id,
  accountType,
  mcName,
  mcId,
  action,
  length = null,
  reason
) {
  const notebook = client.channels.cache.get(config.mcNotebookChannelId);

  const content = `Discord - ${username} - ${id}\n${accountType} - ${mcName} - ${mcId}\n${action}${
    length ? ` - ${length}` : ""
  } - ${reason}`;

  const message = await notebook.send(content).then((message) => {
    return message;
  });

  return message;
}

module.exports = notebook;

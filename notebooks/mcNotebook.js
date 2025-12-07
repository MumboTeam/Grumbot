const { mcNotebookChannelId } = require("../config.json");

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
  const notebook = client.channels.cache.get(mcNotebookChannelId);

  const content = `Discord - ${username} - ${id}\n${accountType} - ${mcName} - ${mcId}\n${action}${
    length ? ` - ${length}` : ""
  } - ${reason}`;

  const message = await notebook.send(content).then((message) => {
    return message;
  });

  return message;
}

module.exports = notebook;

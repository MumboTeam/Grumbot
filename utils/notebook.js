const { notebookChannelId } = require("../config.json");

async function notebook(client, username, id, action, reason, length = null) {
  const notebook = client.channels.cache.get(notebookChannelId);

  const content = `${username} - ${id} - ${action}${
    length ? ` - ${length}` : ""
  } - ${reason}`;

  const message = await notebook.send(content).then((message) => {
    return message;
  });

  return message;
}

module.exports = notebook;

const config = require("../config");

async function notebook(client, username, id, action, reason, length = null) {
  const notebook = client.channels.cache.get(config.notebookChannelId);

  const content = `${username} - ${id} - ${action}${
    length ? ` - ${length}` : ""
  } - ${reason}`;

  const message = await notebook.send(content).then((message) => {
    return message;
  });

  return message;
}

module.exports = notebook;

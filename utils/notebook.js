const { IDS, COLORS } = require("./constants");

async function notebook(client, username, id, action, reason, length = null) {
  const notebook = client.channels.cache.get(IDS.NOTEBOOK_CHANNEL);

  const content = `${username} - ${id} - ${action}${
    length ? ` - ${length}` : ""
  } - ${reason}`;

  const message = await notebook.send(content).then((message) => {
    return message;
  });

  return message;
}

module.exports = notebook;

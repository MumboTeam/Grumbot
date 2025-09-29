const { IDS, COLORS } = require("./constants");

async function notebook(client, username, id, action, reason, length = null) {
  const notebook = client.channels.cache.get(IDS.NOTEBOOK_CHANNEL);

  const message = `${username} - ${id} - ${action} - ${reason}${
    length ? ` - ${length}` : ""
  }`;

  notebook.send(message);
}

module.exports = notebook;

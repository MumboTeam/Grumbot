function formatPlaceholders(str, data) {
  return str.replace(/\{(\w+)\}/g, (_, key) => data[key] ?? `{${key}}`);
}

module.exports = formatPlaceholders;

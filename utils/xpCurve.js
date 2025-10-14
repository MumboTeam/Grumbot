const { xpCurve } = require("../config.json");

const getXp = new Function("x", `return ${xpCurve};`);

module.exports = { getXp };

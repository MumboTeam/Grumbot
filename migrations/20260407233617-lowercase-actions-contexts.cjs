"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.sequelize.query(
      "UPDATE `Cases` SET `action` = LOWER(`action`), `context` = LOWER(`context`);",
    );
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.sequelize.query(`
      UPDATE \`Cases\` 
      SET 
        \`action\` = CONCAT(UPPER(SUBSTR(\`action\`, 1, 1)), LOWER(SUBSTR(\`action\`, 2))), 
        \`context\` = CONCAT(UPPER(SUBSTR(\`context\`, 1, 1)), LOWER(SUBSTR(\`context\`, 2)));
    `);
  },
};

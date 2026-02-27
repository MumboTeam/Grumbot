"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.bulkUpdate(
      "Cases",
      { context: "Spooncraft" },
      { context: "Minecraft" },
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkUpdate(
      "Cases",
      { context: "Minecraft" },
      { context: "Spooncraft" },
    );
  },
};

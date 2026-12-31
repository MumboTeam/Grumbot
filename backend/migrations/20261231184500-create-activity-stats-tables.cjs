"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable(
      "DailyServerStats",
      {
        date: { type: Sequelize.DATEONLY, allowNull: false, primaryKey: true },
        memberJoins: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        },
        memberLeaves: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        },
        messageEdits: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        },
        messageDeletes: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        },
        levelUps: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        },
        vcPeakConcurrent: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        },
        vcPeakAt: { type: Sequelize.DATE, allowNull: true, defaultValue: null },
      },
      { charset: "utf8mb4", collate: "utf8mb4_unicode_ci" },
    );

    await queryInterface.createTable(
      "DailyVoiceStats",
      {
        date: { type: Sequelize.DATEONLY, allowNull: false, primaryKey: true },
        channelId: {
          type: Sequelize.STRING,
          allowNull: false,
          primaryKey: true,
        },
        channelName: { type: Sequelize.STRING(100), allowNull: false },
        memberSeconds: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        },
        peakConcurrent: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        },
      },
      { charset: "utf8mb4", collate: "utf8mb4_unicode_ci" },
    );

    await queryInterface.createTable(
      "DailyCommandStats",
      {
        date: { type: Sequelize.DATEONLY, allowNull: false, primaryKey: true },
        commandName: {
          type: Sequelize.STRING(64),
          allowNull: false,
          primaryKey: true,
        },
        count: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        },
      },
      { charset: "utf8mb4", collate: "utf8mb4_unicode_ci" },
    );
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable("DailyCommandStats");
    await queryInterface.dropTable("DailyVoiceStats");
    await queryInterface.dropTable("DailyServerStats");
  },
};

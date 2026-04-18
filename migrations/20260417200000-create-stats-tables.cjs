"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.sequelize.transaction(async (t) => {
      // MembershipSnapshots
      await queryInterface.createTable(
        "MembershipSnapshots",
        {
          timestamp: {
            type: Sequelize.DATE,
            allowNull: false,
            primaryKey: true,
          },
          count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        },
        { transaction: t },
      );

      // XpSnapshots
      await queryInterface.createTable(
        "XpSnapshots",
        {
          memberId: {
            type: Sequelize.STRING,
            allowNull: false,
            primaryKey: true,
          },
          timestamp: {
            type: Sequelize.DATE,
            allowNull: false,
            primaryKey: true,
          },
          xp: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
        },
        { transaction: t },
      );

      // MessageStats
      await queryInterface.createTable(
        "MessageStats",
        {
          memberId: {
            type: Sequelize.STRING,
            allowNull: false,
            primaryKey: true,
          },
          hour: { type: Sequelize.DATE, allowNull: false, primaryKey: true },
          count: {
            type: Sequelize.INTEGER.UNSIGNED,
            allowNull: false,
            defaultValue: 0,
          },
        },
        { transaction: t },
      );

      // Add lastActiveAt to Members for XP snapshot tracking
      await queryInterface.addColumn(
        "Members",
        "lastActiveAt",
        { type: Sequelize.DATE, allowNull: true, defaultValue: null },
        { transaction: t },
      );

      // Backfill XpSnapshots, one baseline row per member using their current xp
      const members = await queryInterface.select(null, "Members", {
        attributes: [
          "id",
          [Sequelize.fn("COALESCE", Sequelize.col("xp"), 0), "xp"],
        ],
        transaction: t,
      });
      if (members.length > 0) {
        const now = new Date();
        now.setUTCMinutes(0, 0, 0, 0);
        await queryInterface.bulkInsert(
          "XpSnapshots",
          members.map((m) => ({ memberId: m.id, xp: m.xp, timestamp: now })),
          { transaction: t },
        );
      }
    });
  },

  down: async (queryInterface, _Sequelize) => {
    await queryInterface.sequelize.transaction(async (t) => {
      await queryInterface.dropTable("MessageStats", { transaction: t });
      await queryInterface.dropTable("XpSnapshots", { transaction: t });
      await queryInterface.dropTable("MembershipSnapshots", { transaction: t });
      await queryInterface.removeColumn("Members", "lastActiveAt", {
        transaction: t,
      });
    });
  },
};

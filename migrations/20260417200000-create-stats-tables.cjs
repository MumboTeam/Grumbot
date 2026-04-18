"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface, Sequelize) => {
    // MembershipSnapshots
    await queryInterface.createTable("MembershipSnapshots", {
      timestamp: { type: Sequelize.DATE, allowNull: false, primaryKey: true },
      count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
    });

    // XpSnapshots
    await queryInterface.createTable("XpSnapshots", {
      memberId: { type: Sequelize.STRING, allowNull: false, primaryKey: true },
      timestamp: { type: Sequelize.DATE, allowNull: false, primaryKey: true },
      xp: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
    });

    // MessageStats
    await queryInterface.createTable("MessageStats", {
      memberId: { type: Sequelize.STRING, allowNull: false, primaryKey: true },
      hour: { type: Sequelize.DATE, allowNull: false, primaryKey: true },
      count: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
    });

    // Add lastActiveAt to Members for XP snapshot tracking
    await queryInterface.addColumn("Members", "lastActiveAt", {
      type: Sequelize.DATE,
      allowNull: true,
      defaultValue: null,
    });

    // Backfill XpSnapshots with current member XP as a day-zero anchor
    const members = await queryInterface.select(null, "Members", {
      attributes: [
        "id",
        [Sequelize.fn("COALESCE", Sequelize.col("xp"), 0), "xp"],
      ],
    });
    if (members.length > 0) {
      const now = new Date();
      now.setUTCMinutes(0, 0, 0, 0);
      await queryInterface.sequelize.transaction(async (t) => {
        await queryInterface.bulkInsert(
          "XpSnapshots",
          members.map((m) => ({ memberId: m.id, xp: m.xp, timestamp: now })),
          { transaction: t },
        );
      });
    }
  },

  down: async (queryInterface, _Sequelize) => {
    await queryInterface.dropTable("MessageStats");
    await queryInterface.dropTable("XpSnapshots");
    await queryInterface.dropTable("MembershipSnapshots");
    // I really really really hate having raw SQL, but removeColumn is broken 😭
    await queryInterface.sequelize.query(
      "ALTER TABLE `Members` DROP COLUMN `lastActiveAt`",
    );
  },
};

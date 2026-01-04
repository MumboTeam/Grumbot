import { Sequelize } from "sequelize";

export async function initTriggers(sequelize: Sequelize) {
  try {
    // 1. Drop existing triggers
    await sequelize.query("DROP TRIGGER IF EXISTS sync_floodgate_on_insert");
    await sequelize.query("DROP TRIGGER IF EXISTS sync_floodgate_on_update");

    // 2. Create INSERT Trigger
    await sequelize.query(`
      CREATE TRIGGER sync_floodgate_on_insert
      AFTER INSERT ON Members
      FOR EACH ROW
      BEGIN
        IF (NEW.javaId IS NOT NULL AND NEW.javaId != '') 
           AND (NEW.bedrockId IS NOT NULL AND NEW.bedrockId != '') THEN
            INSERT INTO LinkedPlayers (bedrockId, javaUniqueId, javaUsername)
            VALUES (
                UNHEX(LPAD(NEW.bedrockId, 32, '0')),
                UNHEX(REPLACE(NEW.javaId, '-', '')),
                NEW.javaUsername
            );
        END IF;
      END;
    `);

    // 3. Create UPDATE Trigger
    await sequelize.query(`
      CREATE TRIGGER sync_floodgate_on_update
      AFTER UPDATE ON Members
      FOR EACH ROW
      BEGIN
        -- CASE 1: Create/Update Link
        IF (NEW.javaId IS NOT NULL AND NEW.javaId != '') 
           AND (NEW.bedrockId IS NOT NULL AND NEW.bedrockId != '') THEN
           
            INSERT INTO LinkedPlayers (bedrockId, javaUniqueId, javaUsername)
            VALUES (
                UNHEX(LPAD(NEW.bedrockId, 32, '0')),
                UNHEX(REPLACE(NEW.javaId, '-', '')),
                NEW.javaUsername
            )
            ON DUPLICATE KEY UPDATE
                javaUniqueId = VALUES(javaUniqueId),
                javaUsername = VALUES(javaUsername);
        
        -- CASE 2: Delete Link (if either ID became null/empty)
        ELSEIF (OLD.bedrockId IS NOT NULL AND OLD.bedrockId != '') 
           AND (OLD.javaId IS NOT NULL AND OLD.javaId != '') THEN
           
            DELETE FROM LinkedPlayers 
            WHERE bedrockId = UNHEX(LPAD(OLD.bedrockId, 32, '0'));
        END IF;
      END;
    `);

    console.log("Database triggers initialized.");
  } catch (error) {
    console.error("Failed to initialize triggers:", error);
  }
}

import { EmbedBuilder, User } from "discord.js";
import db from "../../models/index.js";
import { Op } from "sequelize";
import config from "../../config.js";

const { Member } = db;

export async function getWhoisEmbed(
  user?: User | null,
  minecraft?: string | null,
) {
  const conditions = [];

  if (user) conditions.push({ id: user.id });
  if (minecraft) {
    conditions.push(
      { javaId: minecraft },
      { javaUsername: minecraft },
      { bedrockId: minecraft },
      { bedrockUsername: minecraft },
    );
  }

  const member = await Member.findOne({
    where: {
      [Op.or]: conditions,
    },
  });

  if (!member) {
    return null;
  }

  const embed = new EmbedBuilder()
    .setColor(parseInt(config.colors.primary))
    .setTitle(" <:mumbospoon:1470890286229094400> User Info")
    .addFields(
      [
        { name: "Discord", value: `<@${member.id}>` },
        { name: "Java Username", value: `\`${member.javaUsername}\`` },
        { name: "Java UUID", value: `\`${member.javaId}\`` },
        { name: "Bedrock Username", value: `\`${member.bedrockUsername}\`` },
        { name: "Bedrock XUID", value: `\`${member.bedrockId}\`` },
      ].filter(
        (field): field is { name: string; value: string } =>
          field.value !== "`null`" &&
          field.value !== "`undefined`" &&
          field.value !== "``",
      ),
    )
    .setThumbnail(
      member.avatar ?? "https://cdn.discordapp.com/embed/avatars/0.png",
    );

  return embed;
}

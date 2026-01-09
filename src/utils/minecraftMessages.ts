export const getNotWhitelistedMessage = (code: string) => {
  return JSON.stringify({
    text: "You are not whitelisted!",
    color: "red",
    extra: [
      {
        text: "\n\nIf you want to link this Minecraft account, please DM ",
        color: "gray",
      },
      {
        text: "@Mumbot",
        color: "blue",
      },
      {
        text: " with this code: ",
        color: "gray",
      },
      {
        text: code,
        color: "white",
      },
      {
        text: "\n\nNot in the Discord yet?",
        color: "gray",
      },
      {
        text: "\ndiscord.gg/yPafK59A8b",
        color: "blue",
        underlined: true,
      },
    ],
  });
};

export const getMemberNotInServerMessage = () => {
  return JSON.stringify({
    text: "You must be a member of the Discord server to join!",
    color: "red",
    extra: [
      {
        text: "\n\nJoin at: ",
        color: "gray",
      },
      {
        text: "discord.gg/yPafK59A8b",
        color: "blue",
        underlined: true,
      },
    ],
  });
};

export const getSpooncraftLevelMessage = () => {
  return JSON.stringify({
    text: "You are not a high enough level to join this server. Keep chatting!",
    color: "red",
  });
};

interface BanDetails {
  reason: string;
  expiryStr?: string;
  moderatorName: string;
}

export const getBanMessage = (details: BanDetails) => {
  const components: any = {
    text: "You are banned from this server!",
    color: "red",
    bold: true,
    extra: [
      {
        text: "\n\nReason: " + details.reason,
        color: "yellow",
        bold: false,
      },
    ],
  };

  if (details.expiryStr) {
    components.extra.push({
      text: "\nExpires in: " + details.expiryStr,
      color: "yellow",
      bold: false,
    });
  }

  components.extra.push({
    text: "\n\nBanned by: " + details.moderatorName,
    color: "gray",
    bold: false,
  });

  return JSON.stringify(components);
};

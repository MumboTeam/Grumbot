import config from "../config.js";

interface DiscordUser {
  id: string;
  username: string;
  discriminator?: string;
  avatar?: string | null;
  locale?: string;
  email?: string | null;
  [key: string]: unknown;
}

export default {
  getDiscordUser: async (accessToken: string): Promise<DiscordUser> => {
    const response = await fetch("https://discord.com/api/users/@me", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch Discord user: ${response.statusText}`);
    }

    return response.json();
  },

  refreshAccessToken: async (refreshToken: string) => {
    const response = await fetch(
      `${config.secrets.discordApiUrl}/oauth2/token`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: `Basic ${Buffer.from(
            `${config.secrets.clientId}:${config.secrets.client_secret}`,
          ).toString("base64")}`,
        },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: refreshToken,
          redirect_uri: config.secrets.discordRedirectUrl,
        }),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Failed to refresh token: ${response.statusText} - ${errorText}`,
      );
    }

    return response.json();
  },
};

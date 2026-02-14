type Props = {
  uuid?: string;
  xuid?: string;
  className?: string;
};

export default function MinecraftHead({ uuid, xuid, className }: Props) {
  if (!uuid && xuid) uuid = parseInt(xuid).toString(16).padStart(32, "0");

  return (
    <img
      src={
        uuid ? `https://mc-heads.net/avatar/${uuid}/64` : "/assets/steve.png"
      }
      alt=""
      className={className}
    />
  );
}

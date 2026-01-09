export default function Home() {
  return (
    <div className="flex flex-col gap-5 items-center justify-center h-dvh max-md:-mt-16">
      <div className="w-64 drop-shadow-xl drop-shadow-black/50">
        <img src="/assets/grumbot.png" alt="Grumbot logo" />
      </div>
      <div className="flex flex-col text-center text-white">
        <h1 className="font-bold text-7xl text-shadow-header text-shadow-black">
          Grumbot
        </h1>
        <h2 className="font-semibold text-2xl text-shadow-md text-shadow-black/50">
          The multi-purpose bot for the Mumbo Jumbo Discord.
        </h2>
      </div>
    </div>
  );
}

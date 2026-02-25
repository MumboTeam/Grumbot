import SignInButton from "./components/SignInButton";

export default function Home() {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-5 max-md:-mt-16">
      <div className="w-64 drop-shadow-xl drop-shadow-black/50">
        <img src="/assets/grumbot.png" alt="Grumbot logo" />
      </div>
      <div className="m-5 flex flex-col text-center text-white">
        <h1 className="text-7xl font-bold text-shadow-black text-shadow-header">
          Grumbot
        </h1>
        <h2 className="text-2xl font-semibold text-shadow-black text-shadow-header-sm">
          The multi-purpose bot for the Mumbo Jumbo Discord.
        </h2>
      </div>
      <SignInButton />
    </div>
  );
}

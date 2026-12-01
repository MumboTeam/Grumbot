"use client";

import Link from "next/link";
import discordIcon from "../../public/assets/discord.svg";
import Image from "next/image";
import useUser from "../hooks/useUser";

export default function SignInButton() {
  const { user } = useUser();

  return (
    !user && (
      <Link
        href={"/login"}
        prefetch={false}
        className="flex cursor-pointer flex-row items-center gap-3 rounded-lg bg-[#5865F2] px-5 py-2 text-xl font-medium text-white shadow-md transition hover:brightness-80 active:brightness-60"
      >
        <Image src={discordIcon} alt="" className="w-6" />
        <span className="label-align">Sign in with Discord</span>
      </Link>
    )
  );
}

import { Icon } from "@iconify/react";
import { useRouter } from "next/navigation";

function BackButton() {
  const router = useRouter();
  return (
    //button will only show on pages that arent / as will be given hidden class
    <button
      onClick={() => router.back()}
      className="flex flex-row items-center gap-2 font-medium transition hover:opacity-80 active:opacity-60 cursor-pointer text-lg text-white"
    >
      <Icon icon="ph:arrow-left-bold"></Icon>
      <span className="pt-0.5">Back</span>
    </button>
  );
}

export default BackButton;

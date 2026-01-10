import { Icon } from "@iconify/react";
import { useRouter } from "next/navigation";

function BackButton() {
  const router = useRouter();
  return (
    //button will only show on pages that arent / as will be given hidden class
    <button
      onClick={() => router.back()}
      className="flex cursor-pointer flex-row items-center gap-2 text-lg font-medium text-white transition hover:opacity-80 active:opacity-60"
    >
      <Icon icon="ph:arrow-left-bold"></Icon>
      <span className="pt-0.5">Back</span>
    </button>
  );
}

export default BackButton;

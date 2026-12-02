import useSWR from "swr";
import type { MemberInfo } from "../../../backend/src/api/routes/members";

const fetcher = (url: string) =>
  fetch(url).then((r) => {
    if (!r.ok) {
      throw new Error(r.status.toString());
    }
    return r.json();
  });

export default function useUser() {
  const { data, error, isLoading, mutate } = useSWR(`/api/members/me`, fetcher);

  const user: MemberInfo = data;

  return {
    user,
    isLoading,
    isError: error,
    mutate,
  };
}

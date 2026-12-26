/** SWR fetcher that throws on HTTP errors, with the status code as the message. */
export async function fetcher(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(res.status.toString());
  return res.json();
}

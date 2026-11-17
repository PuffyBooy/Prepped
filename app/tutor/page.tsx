import { redirect } from "next/navigation";

type Props = { searchParams: Promise<Record<string, string | undefined>> };

/** Der große Tutor ist jetzt die Startseite – alte Links (/tutor?chat=…) führen dorthin. */
export default async function TutorSeite({ searchParams }: Props) {
  const sp = new URLSearchParams(Object.entries(await searchParams).filter((e): e is [string, string] => typeof e[1] === "string"));
  redirect(sp.size ? `/?${sp}` : "/");
}

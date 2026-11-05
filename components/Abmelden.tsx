"use client";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function Abmelden() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await authClient.signOut();
        router.push("/login");
        router.refresh();
      }}
    >
      Abmelden
    </button>
  );
}

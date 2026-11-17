"use client";
import Form from "next/form";
import { useRef } from "react";

/**
 * Filter-Formular, das sofort wirkt: Auswahllisten beim Ändern, Suchfelder kurz nach dem Tippen – ohne „Filtern“-Knopf.
 * (Enter im Suchfeld geht natürlich auch.)
 */
export default function AutoFilter({ action, className, children }: { action: string; className?: string; children: React.ReactNode }) {
  const form = useRef<HTMLFormElement>(null);
  const warte = useRef<ReturnType<typeof setTimeout> | null>(null);
  return (
    <Form
      ref={form}
      action={action}
      className={className}
      replace
      onChange={(e) => {
        const t = e.target as HTMLElement;
        if (warte.current) clearTimeout(warte.current);
        if (t instanceof HTMLSelectElement || (t instanceof HTMLInputElement && (t.type === "checkbox" || t.type === "radio" || t.type === "date"))) {
          form.current?.requestSubmit();
        } else {
          warte.current = setTimeout(() => form.current?.requestSubmit(), 450);
        }
      }}
    >
      {children}
    </Form>
  );
}

import { mailWillkommen, mailZugangAngelegt } from "../../lib/mail-vorlagen.ts";
const s = mailWillkommen("anna", "https://x/", "https://x/b", "mitglied");
const l = mailWillkommen("lena", "https://x/", undefined, "lehrkraft");
const z = mailZugangAngelegt("ben", "Frau Lehner", "7b", "https://x/p", "mitglied");
console.log(JSON.stringify({ s: s.text, l: l.text, z: z.text, html: s.html.includes("Foto vom Stoff machen") }));

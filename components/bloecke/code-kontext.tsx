"use client";
import { createContext, useContext, type ReactNode } from "react";

/**
 * Schalter code_feld: Ist das Code-Feld für die Person an? Die Lernseite (Server) prüft den Schalter und legt den Wert
 * hier ab; ohne diesen Rahmen (Fehlerheft, Übungssets, Vorschau …) zeigt der Baustein „code“ Aufgabe, Startcode und
 * Lösung als Text (codeText in lib/code/baustein.ts). Der Baukasten zeigt die Vorschau selbst (lib/baukasten/puck-config.tsx).
 */
const CodeKontext = createContext(false);

export function CodeAn({ an, children }: { an: boolean; children: ReactNode }) {
  return <CodeKontext.Provider value={an}>{children}</CodeKontext.Provider>;
}

export function useCodeAn() {
  return useContext(CodeKontext);
}

/**
 * Schalter sql_uebung / er_diagramm (Datenbanken, Etappe 2): Sind SQL-Übung bzw. ER-Diagramm für die Person an?
 * Wie CodeAn: ohne Rahmen zeigen die Bausteine Aufgabe und Lösung als Text.
 */
const DatenbankKontext = createContext<{ sql: boolean; er: boolean }>({ sql: false, er: false });

export function DatenbankAn({ sql, er, children }: { sql: boolean; er: boolean; children: ReactNode }) {
  return <DatenbankKontext.Provider value={{ sql, er }}>{children}</DatenbankKontext.Provider>;
}

export function useSqlAn() {
  return useContext(DatenbankKontext).sql;
}

export function useErAn() {
  return useContext(DatenbankKontext).er;
}

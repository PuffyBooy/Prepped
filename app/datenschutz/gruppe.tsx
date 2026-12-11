/** Eine Zeile der Übersicht „Welche Daten, wofür, wie lange“ */
export type Zeile = { daten: React.ReactNode; zweck: React.ReactNode; grundlage: React.ReactNode; dauer: React.ReactNode };

/**
 * Eine Gruppe der Übersicht „Welche Daten, wofür, wie lange“ – mit den Spaltenköpfen einer Sprache (texte.ts).
 * Einmal pro Sprache außerhalb der Seite anlegen: const Gruppe = gruppeFuer(TEXTE.de.spalten).
 */
export function gruppeFuer(spalten: readonly [string, string, string, string]) {
  return function Gruppe({ id, titel, zeilen }: { id: string; titel: string; zeilen: Zeile[] }) {
    return (
      <div className="stapel" style={{ gap: 8 }}>
        <h3 id={id}>{titel}</h3>
        <div className="o-tabelle">
          <table>
            <thead>
              <tr>
                {spalten.map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {zeilen.map((z, i) => (
                <tr key={i}>
                  <td>{z.daten}</td>
                  <td>{z.zweck}</td>
                  <td>{z.grundlage}</td>
                  <td>{z.dauer}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };
}

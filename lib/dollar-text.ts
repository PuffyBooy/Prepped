/** 1234567 Millionstel → „1,23 $“ (für Server- und Client-Komponenten) */
export function dollarText(mikro: number) {
  return `${(mikro / 1_000_000).toFixed(2).replace(".", ",")} $`;
}

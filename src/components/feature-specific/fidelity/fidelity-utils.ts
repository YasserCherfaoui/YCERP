const money = new Intl.NumberFormat("en-DZ", {
  style: "currency",
  currency: "DZD",
  maximumFractionDigits: 0,
});

export const formatFidelityDZD = (value: number) => money.format(value);

export const formatPoints = (value: number) =>
  `${new Intl.NumberFormat("en-DZ").format(value)} pts`;

export function fidelitySourceLabel(type?: string, id?: number | null): string {
  if (!type || !id) return "—";
  if (type === "woo_order") return `Order #${id}`;
  if (type === "sale") return `Sale S-${id}`;
  return `${type.replace(/_/g, " ")} #${id}`;
}

export function rupees(value: number | string): string {
  return "₹" + Number(value).toLocaleString("en-IN");
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

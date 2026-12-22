// Split the decimal digits before converting so 1.15 never becomes 114.999… paise.
export function toPaise(value: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null;
  const [rupees, fraction = ""] = value.split(".");
  const paise = Number(rupees + fraction.padEnd(2, "0"));
  return Number.isSafeInteger(paise) ? paise : null;
}

export function inr(paise: number) {
  const whole = Math.floor(paise / 100).toLocaleString("en-IN");
  return `₹${whole}.${String(paise % 100).padStart(2, "0")}`;
}

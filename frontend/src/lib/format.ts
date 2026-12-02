import type { Outcome } from "./rps";

export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

export function outcomeColor(outcome: Outcome): string {
  switch (outcome.tag) {
    case "Win":
      return "text-emerald-400";
    case "Lose":
      return "text-rose-400";
    case "Draw":
      return "text-amber-300";
  }
}

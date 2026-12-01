export function formatBs(amount: number): string {
  return `Bs ${amount.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatCompactBs(amount: number): string {
  return `Bs ${amount.toLocaleString('es-BO', { maximumFractionDigits: 0 })}`;
}

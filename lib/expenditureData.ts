export type Expenditure = {
  id: string
  amount: number
  date: string
  description?: string
}

// Minimal placeholder list; replace with real expenditures as needed.
export const expenditures: Expenditure[] = []

export function getTotalExpenditure(): number {
  try {
    return expenditures.reduce((sum, e) => sum + (Number(e.amount) || 0), 0)
  } catch {
    return 0
  }
}

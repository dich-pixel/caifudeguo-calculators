export interface OrigResult {
  fondsA_step1: number
  rente: number
  luecke: number
  fondsB_step4: number
  jahrA: number
  monA: number
  jahrB: number
  monB: number
  total: number
}
export function original(i: Record<string, string>): OrigResult

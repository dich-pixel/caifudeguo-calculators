// Reference copy of scenarios() as of 0.1.3 (commit 838d60c), used to prove auto-fill parity. Test only.
import type { RawInputs } from '../src/core/calc'
import type { ScenarioCell } from '../src/core/extras'
import { compute } from '../src/core/calc'

export function scenarios013(raw: RawInputs): { ages: number[], rates: number[], cells: ScenarioCell[] } {
  const base = compute(raw)
  const age0 = base.fruehAlter2
  const alt = age0 + 5 < base.renteAlter2 ? age0 + 5 : age0 - 5
  const ages = [...new Set([age0, alt])].sort((x, y) => x - y)
  const rate0 = base.entnahmerate * 100
  const rates = [...new Set([3, 4, Math.round(rate0 * 10) / 10])].sort((x, y) => x - y)
  const cells: ScenarioCell[] = []
  for (const age of ages) {
    for (const rate of rates) {
      const r1 = compute({ ...raw, fruehrente_alter: String(age), renten_alter: String(base.renteAlter2), entnahmerate: String(rate) })
      const r2 = compute({ ...raw, fruehrente_alter2: String(age), fondsA_val: String(r1.fondsA), fondsB_val: String(r1.fondsB), entnahmerate: String(rate) })
      const current = age === age0 && Math.abs(rate - rate0) < 1e-9
      if (current)
        cells.push({ age, rate, fondsA: base.fA, fondsB: base.fB, total: base.total, current })
      else
        cells.push({ age, rate, fondsA: r1.fondsA, fondsB: r1.fondsB, total: r2.total, current })
    }
  }
  return { ages, rates, cells }
}

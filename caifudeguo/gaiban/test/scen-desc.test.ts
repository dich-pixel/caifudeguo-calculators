import { describe, expect, it } from 'vitest'
import { de, zh } from '../src/i18n/messages'

// Exact scenario-table note approved by Rich (0.1.4). Compared character for character.
const ZH = '以第5步实际使用的基金A、基金B为基准（自动带入时就是第1步、第4步算出的值），换不同的自愿退休年龄和每年取出的比例：基金A按空窗年数的比例换算，基金B按取出比例的反比换算，再用第5步的目前年龄、法定退休年龄和回报率算出每月存入。'
const DE = 'Ausgehend von den in Schritt 5 tatsächlich verwendeten Werten für Fonds A und Fonds B (bei automatischer Übernahme sind das die Ergebnisse aus Schritt 1 und 4) werden das Alter beim freiwilligen Ruhestand und die Entnahmerate variiert: Fonds A wird im Verhältnis der Jahre bis zur gesetzlichen Rente umgerechnet, Fonds B umgekehrt proportional zur Entnahmerate. Die monatliche Sparrate ergibt sich mit aktuellem Alter, gesetzlichem Rentenalter und Rendite aus Schritt 5.'

describe('scenario-table note text', () => {
  it('zh matches the approved text exactly', () => {
    expect(zh.scenDesc).toBe(ZH)
  })
  it('de matches the approved text exactly', () => {
    expect(de.scenDesc).toBe(DE)
  })
})

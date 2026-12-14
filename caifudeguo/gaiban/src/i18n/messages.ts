// UI texts. zh: original wording from caifudeguo.de (typo fixes marked "fix"); everything marked
// "new" and the whole German dictionary are proposals that need Rich's approval. AGPL-3.0-only.
import type { FieldId } from '../core/calc'
import type { WarningId } from '../core/extras'

export type Lang = 'zh' | 'de'

export interface Dict {
  docTitle: string
  heroTitle: string
  heroText: string
  langLabel: string
  themeLabel: string
  stepBadge: string
  steps: { title: string, desc: string, formula: string, hint?: string }[]
  fundBNote: string
  fields: Record<FieldId, { label: string, unit: string }>
  results: Record<'fondsA' | 'rente' | 'luecke' | 'fondsB' | 'jahrA' | 'monA' | 'jahrB' | 'monB', { label: string, unit: string }>
  summaryTitle: string
  summary: { fondsA: string, fondsB: string, monA: string, monB: string, total: string, perMonth: string }
  disclaimer: string
  rentenwertInfoLabel: string
  rentenwertInfo: string
  linked: string
  linkedTitle: string
  relink: string
  fallback: string
  warnings: Record<WarningId, string>
  worked: string
  workedNone: string
  chartTitle: string
  chartA: string
  chartB: string
  chartAge: string
  chartSave: string
  chartGap: string
  chartNote: string
  chartNoteZero: string
  chartNA: string
  chartAria: string
  tableToggle: string
  tableCols: [string, string, string, string]
  scenTitle: string
  scenDesc: string
  scenAge: string
  scenRate: string
  scenTotal: string
  scenFunds: string
  scenCurrent: string
  live: string
}

export const zh: Dict = {
  docTitle: '丐版财富自由计算器',
  heroTitle: '存多少钱可以实现丐版财富自由?',
  heroText: '本计算器帮你预估需要为提前退休攒多少钱，具体说明请看前文',
  langLabel: '语言', // new
  themeLabel: '切换深色模式', // new
  stepBadge: '第{n}步',
  steps: [
    {
      title: '基金 A – 从自愿退休到法定退休',
      // fix: 「基金A总额的总额」→「基金A的总额」
      desc: '首先计算需要为自愿退休到法定退休之间这段儿时间存多少资产，也就是基金A的总额。这里你需要考虑一个你想自愿退休的年龄，计算器的默认值是55岁。法定退休年龄的默认值是67岁。你还需要假设一个每月的开销，完全可以参照你目前的生活开销水平。',
      formula: '基金A总额（自愿退休那一刻） = 每月开销 × 12 × (法定退休年龄 − 自愿退休的年龄)',
    },
    {
      title: '德国法定养老金',
      desc: '接下来你需要找出每年发给你的那张Rentenbescheid，读取上面预测的法定退休金。如果不想找，也可以用下面的计算器粗略估计。你需要填写你退休时的Entgeltpunkte。如果你是平均工资，那就是每工作1年就1个点。如果到退休工作40年，那就是40个点。当然了，还需要考虑上面说的提前自愿退休的事情。如果55岁自愿退休，那么后面12年自然就不会积攒Entgeltpunkte。这里我采用默认值50。',
      // new: Rentenwert is an input now
      formula: '法定退休金 = Entgeltpunkte × Rentenwert',
    },
    {
      title: 'Rentenlücke – 退休后需要的被动收入',
      desc: '接下来你需要把上面提到的“每月开销”和“法定退休金”填写到下一个计算器里，就可以算出你退休后还需要多少被动收入了。',
      formula: 'Rentenlücke = 每月开销 − 法定退休金',
    },
    {
      title: '计算需要多少资产在基金B里',
      desc: '把上面的Rentenlücke填写到下一个公式里，另外你还需要设定一个每年取出的比例，我建议在3%-4%之间，这里默认3%',
      formula: '基金B总额（退休那一刻） = Rentenlücke × 12 ÷ 每年取出的比例',
    },
    {
      title: '存钱阶段每月存多少？',
      desc: '终于要计算存钱期间需要每月为两个基金存多少钱了。你需要把上面计算出来的两个基金的总额填写进去，另外再预估一个你的投资回报率，这里默认5%。',
      formula: '每年需要为基金A存入 = 基金A总额 × r ÷ ((1+r)^n − 1)\n每年需要为基金B存入 = 基金B总额 × r ÷ (((1+r)^n − 1) × (1+r)^m)',
      // fix: n now matches the code (+1)
      hint: 'n = 自愿退休的年龄 − 目前年龄 + 1（存钱的年数，今年也算一年） | m = 法定退休年龄 − 自愿退休的年龄 | r = 投资年化回报率',
    },
  ],
  fundBNote: '关于基金B: 退休后才需要取用基金B，届时有了法定养老金来助阵，对它的需求也就会相应的少一些',
  fields: {
    monatliche_ausgaben: { label: '每月开销', unit: '€ / 每月' },
    fruehrente_alter: { label: '自愿退休的年龄', unit: '年' },
    renten_alter: { label: '法定退休年龄', unit: '年' },
    entgeltpunkte: { label: 'Entgeltpunkte', unit: 'Punkte' },
    rentenwert: { label: 'Rentenwert', unit: '€ / 点' }, // new
    ausgaben_b: { label: '每月开销', unit: '€ / 月' },
    rente_b: { label: '法定退休金', unit: '€ / 月' },
    luecke_c: { label: 'Rentenlücke', unit: '€ / 每月' },
    entnahmerate: { label: '每年取出的比例', unit: '% / 每年' },
    fondsA_val: { label: '基金A总额', unit: '€' },
    fondsB_val: { label: '基金B总额', unit: '€' },
    rendite: { label: '投资回报率', unit: '% / 年' },
    alter_jetzt: { label: '目前年龄', unit: '岁' },
    fruehrente_alter2: { label: '自愿退休的年龄', unit: '岁' },
    renten_alter2: { label: '法定退休年龄', unit: '岁' },
  },
  results: {
    fondsA: { label: '基金A总额（自愿退休那一刻）', unit: '€' },
    rente: { label: '预估的法定退休金', unit: '€ / 每月' }, // fix: 「预估的没有法定退休金」
    luecke: { label: 'Rentenlücke – 退休后需要的被动收入', unit: '€ / 月' },
    fondsB: { label: '基金B总额（退休那一刻）', unit: '€' },
    jahrA: { label: '每年需要为基金A存入', unit: '€ / 年' },
    monA: { label: '每月需要为基金A存入', unit: '€ / 月' },
    jahrB: { label: '每年需要为基金B存入', unit: '€ / 年' },
    monB: { label: '每月需要为基金B存入', unit: '€ / 月' }, // fix: 「M每月…」
  },
  summaryTitle: '结果总览',
  summary: { fondsA: '基金A总额', fondsB: '基金B总额', monA: '每月需要为基金A存入', monB: '每月需要为基金B存入', total: '每月需要存入两个基金的加和', perMonth: '/ 月' }, // fix: "/ Monat"
  disclaimer: 'Alle Berechnungen sind Schätzungen und dienen nur zu Informationszwecken. Keine Anlageberatung.以上计算结果皆为估算，只是为了分享信息，不构成任何投资建议',
  rentenwertInfoLabel: '关于 Rentenwert 的说明', // new
  // new (proposal)
  rentenwertInfo: 'Rentenwert（养老金点值）是 1 个 Entgeltpunkt 每月对应的税前法定养老金。前文用的是 37,60 €（2023 年 7 月至 2024 年 6 月的值），所以这里默认 37,6，结果和前文一致。这个值每年 7 月 1 日调整：2024 年 7 月起 39,32 €，2025 年 7 月起 40,79 €，2026 年 7 月起 42,52 €（来源：Rentenwertbestimmungsverordnung，gesetze-im-internet.de）。想按最新的值估算，可以把它改掉。',
  linked: '自动带入', // new
  linkedTitle: '来自第{n}步的结果；手动修改后不再自动更新', // new
  relink: '恢复自动', // new
  fallback: '空白或 0：已按 {v} 计算', // new
  warnings: { // new
    'frueh-ge-rente': '自愿退休的年龄不小于法定退休年龄，基金A会是 0 或负数。',
    'n-nonpos': '目前年龄大于自愿退休的年龄，存钱年数 n ≤ 0，所以每年/每月存入显示为 0。',
    'n-one': '目前年龄等于自愿退休的年龄，只剩 1 年存钱（n = 1）。',
    'luecke-neg': '法定退休金高于每月开销，Rentenlücke 是负数。',
    'rendite-neg': '回报率为负数时，计算器不计回报平摊：基金A ÷ n，基金B ÷ (n + m)。',
    'range': '超出建议范围（{min} – {max}），仍照常计算。',
    'mismatch': '和第{step}步的结果（{value}）不一样。',
  },
  worked: '代入计算', // new
  workedNone: '存钱年数 n ≤ 0，不计算。', // new
  chartTitle: '基金A和基金B每年年末的余额', // new
  chartA: '基金A',
  chartB: '基金B',
  chartAge: '年龄', // new
  chartSave: '存钱阶段', // new
  chartGap: '自愿退休 → 法定退休', // new
  chartNote: '按第5步的数字推算：存钱阶段每年年末存入；自愿退休后基金A按 0 % 回报每年平均取用，基金B继续按回报率增长，到法定退休时正好是基金B总额。仅为示意。', // new
  chartNoteZero: '回报率为负数，按不计回报推算：基金A存 n 年，基金B存 n + m 年；自愿退休后基金A每年平均取用。仅为示意。', // new
  chartNA: '年龄都是整数、存钱年数 1 到 100 年时才显示图表。', // new
  chartAria: '柱状图：{from} 岁到 {to} 岁每年年末基金A和基金B的余额。最高合计 {max} €。', // new
  tableToggle: '逐年明细', // new
  tableCols: ['年龄', '基金A', '基金B', '合计'], // new
  scenTitle: '情景对比', // new
  scenDesc: '以第5步实际使用的基金A、基金B为基准（自动带入时就是第1步、第4步算出的值），换不同的自愿退休年龄和每年取出的比例：在第5步手动改过的基金，A按空窗年数的比例换算、B按取出比例的反比换算，没改过的按第1步、第4步的算法重新推导；再用第5步的目前年龄、法定退休年龄和回报率算出每月存入。', // new
  scenAge: '{v} 岁自愿退休', // new
  scenRate: '取出 {v} %', // new
  scenTotal: '每月 {v} €', // new
  scenFunds: 'A {a} € · B {b} €', // new
  scenCurrent: '当前', // new
  live: '每月需要存入两个基金的加和：{v} €', // new
}

// Whole German dictionary: proposal.
export const de: Dict = {
  docTitle: 'Rechner: finanzielle Freiheit in der Sparversion',
  heroTitle: 'Wie viel muss ich für die finanzielle Freiheit in der Sparversion sparen?',
  heroText: 'Der Rechner schätzt, wie viel Sie für einen früheren Ruhestand sparen müssen. Erläuterungen stehen im Artikel oben.',
  langLabel: 'Sprache',
  themeLabel: 'Dunkelmodus umschalten',
  stepBadge: 'Schritt {n}',
  steps: [
    {
      title: 'Fonds A – vom freiwilligen bis zum gesetzlichen Ruhestand',
      desc: 'Zuerst berechnen wir, wie viel Vermögen Sie für die Zeit zwischen freiwilligem und gesetzlichem Ruhestand brauchen – also die Summe von Fonds A. Dafür wählen Sie das Alter, in dem Sie freiwillig aufhören möchten (Standard: 55), und das gesetzliche Rentenalter (Standard: 67). Außerdem schätzen Sie Ihre monatlichen Ausgaben; Ihre heutigen Lebenshaltungskosten sind ein guter Anhaltspunkt.',
      formula: 'Fonds A (bei freiwilligem Ruhestand) = monatliche Ausgaben × 12 × (gesetzliches Rentenalter − Alter beim freiwilligen Ruhestand)',
    },
    {
      title: 'Gesetzliche Rente',
      desc: 'Als Nächstes lesen Sie die prognostizierte Rente aus Ihrer jährlichen Renteninformation (Rentenbescheid) ab. Alternativ schätzen Sie sie hier grob: Tragen Sie die Entgeltpunkte ein, die Sie bis zum Ruhestand haben werden. Mit Durchschnittsverdienst gibt es 1 Punkt pro Arbeitsjahr, nach 40 Jahren also 40 Punkte. Denken Sie an den freiwilligen Ruhestand: Wer mit 55 aufhört, sammelt in den 12 Jahren danach keine Entgeltpunkte mehr. Standardwert hier: 50.',
      formula: 'Gesetzliche Rente = Entgeltpunkte × Rentenwert',
    },
    {
      title: 'Rentenlücke – benötigtes passives Einkommen im Ruhestand',
      desc: 'Tragen Sie nun die monatlichen Ausgaben und die gesetzliche Rente von oben ein. So sehen Sie, wie viel passives Einkommen Ihnen im Ruhestand noch fehlt.',
      formula: 'Rentenlücke = monatliche Ausgaben − gesetzliche Rente',
    },
    {
      title: 'Wie viel Vermögen braucht Fonds B?',
      desc: 'Setzen Sie die Rentenlücke in die nächste Formel ein und wählen Sie eine jährliche Entnahmerate. Empfehlung: 3–4 %, Standard: 3 %.',
      formula: 'Fonds B (bei gesetzlichem Ruhestand) = Rentenlücke × 12 ÷ jährliche Entnahmerate',
    },
    {
      title: 'Wie viel muss ich monatlich sparen?',
      desc: 'Zum Schluss berechnen wir, wie viel Sie in der Sparphase monatlich in beide Fonds einzahlen müssen. Tragen Sie die beiden Fondssummen von oben ein und schätzen Sie Ihre Rendite (Standard: 5 %).',
      formula: 'Jährliche Sparrate Fonds A = Fonds A × r ÷ ((1+r)^n − 1)\nJährliche Sparrate Fonds B = Fonds B × r ÷ (((1+r)^n − 1) × (1+r)^m)',
      hint: 'n = Alter beim freiwilligen Ruhestand − aktuelles Alter + 1 (Sparjahre, das laufende Jahr mitgezählt) | m = gesetzliches Rentenalter − Alter beim freiwilligen Ruhestand | r = jährliche Rendite',
    },
  ],
  fundBNote: 'Zu Fonds B: Fonds B wird erst ab dem gesetzlichen Ruhestand gebraucht. Dann hilft die gesetzliche Rente mit, deshalb muss er entsprechend weniger leisten.',
  fields: {
    monatliche_ausgaben: { label: 'Monatliche Ausgaben', unit: '€ / Monat' },
    fruehrente_alter: { label: 'Alter beim freiwilligen Ruhestand', unit: 'Jahre' },
    renten_alter: { label: 'Gesetzliches Rentenalter', unit: 'Jahre' },
    entgeltpunkte: { label: 'Entgeltpunkte', unit: 'Punkte' },
    rentenwert: { label: 'Rentenwert', unit: '€ / Punkt' },
    ausgaben_b: { label: 'Monatliche Ausgaben', unit: '€ / Monat' },
    rente_b: { label: 'Gesetzliche Rente', unit: '€ / Monat' },
    luecke_c: { label: 'Rentenlücke', unit: '€ / Monat' },
    entnahmerate: { label: 'Jährliche Entnahmerate', unit: '% / Jahr' },
    fondsA_val: { label: 'Fonds A gesamt', unit: '€' },
    fondsB_val: { label: 'Fonds B gesamt', unit: '€' },
    rendite: { label: 'Rendite', unit: '% / Jahr' },
    alter_jetzt: { label: 'Aktuelles Alter', unit: 'Jahre' },
    fruehrente_alter2: { label: 'Alter beim freiwilligen Ruhestand', unit: 'Jahre' },
    renten_alter2: { label: 'Gesetzliches Rentenalter', unit: 'Jahre' },
  },
  results: {
    fondsA: { label: 'Fonds A (bei freiwilligem Ruhestand)', unit: '€' },
    rente: { label: 'Geschätzte gesetzliche Rente', unit: '€ / Monat' },
    luecke: { label: 'Rentenlücke – benötigtes passives Einkommen', unit: '€ / Monat' },
    fondsB: { label: 'Fonds B (bei gesetzlichem Ruhestand)', unit: '€' },
    jahrA: { label: 'Jährliche Sparrate Fonds A', unit: '€ / Jahr' },
    monA: { label: 'Monatliche Sparrate Fonds A', unit: '€ / Monat' },
    jahrB: { label: 'Jährliche Sparrate Fonds B', unit: '€ / Jahr' },
    monB: { label: 'Monatliche Sparrate Fonds B', unit: '€ / Monat' },
  },
  summaryTitle: 'Ergebnis im Überblick',
  summary: { fondsA: 'Fonds A gesamt', fondsB: 'Fonds B gesamt', monA: 'Monatliche Sparrate Fonds A', monB: 'Monatliche Sparrate Fonds B', total: 'Monatliche Sparrate für beide Fonds zusammen', perMonth: '/ Monat' },
  disclaimer: 'Alle Berechnungen sind Schätzungen und dienen nur zu Informationszwecken. Keine Anlageberatung.',
  rentenwertInfoLabel: 'Erläuterung zum Rentenwert',
  rentenwertInfo: 'Der Rentenwert ist die monatliche Bruttorente für einen Entgeltpunkt. Der Artikel rechnet mit 37,60 € (gültig von Juli 2023 bis Juni 2024); deshalb ist 37,6 voreingestellt und die Ergebnisse entsprechen dem Artikel. Der Wert wird jedes Jahr zum 1. Juli angepasst: ab Juli 2024 39,32 €, ab Juli 2025 40,79 €, ab Juli 2026 42,52 € (Quelle: Rentenwertbestimmungsverordnung, gesetze-im-internet.de). Für eine Schätzung mit dem aktuellen Wert können Sie ihn ändern.',
  linked: 'automatisch übernommen',
  linkedTitle: 'Ergebnis aus Schritt {n}; nach manueller Änderung wird es nicht mehr automatisch aktualisiert',
  relink: 'Wieder automatisch',
  fallback: 'Leer oder 0: berechnet mit {v}',
  warnings: {
    'frueh-ge-rente': 'Das Alter beim freiwilligen Ruhestand ist nicht kleiner als das gesetzliche Rentenalter – Fonds A wird 0 oder negativ.',
    'n-nonpos': 'Das aktuelle Alter liegt über dem Alter beim freiwilligen Ruhestand (n ≤ 0); die Sparraten werden als 0 angezeigt.',
    'n-one': 'Aktuelles Alter = Alter beim freiwilligen Ruhestand: nur noch 1 Sparjahr (n = 1).',
    'luecke-neg': 'Die gesetzliche Rente ist höher als die Ausgaben – die Rentenlücke ist negativ.',
    'rendite-neg': 'Bei negativer Rendite rechnet der Rechner ohne Rendite: Fonds A ÷ n, Fonds B ÷ (n + m).',
    'range': 'Außerhalb des empfohlenen Bereichs ({min} – {max}); es wird trotzdem gerechnet.',
    'mismatch': 'Weicht vom Ergebnis aus Schritt {step} ab ({value}).',
  },
  worked: 'Rechenweg',
  workedNone: 'n ≤ 0 – keine Berechnung.',
  chartTitle: 'Stand von Fonds A und Fonds B am Jahresende',
  chartA: 'Fonds A',
  chartB: 'Fonds B',
  chartAge: 'Alter',
  chartSave: 'Sparphase',
  chartGap: 'Freiwilliger → gesetzlicher Ruhestand',
  chartNote: 'Abgeleitet aus den Zahlen in Schritt 5: In der Sparphase wird jeweils zum Jahresende eingezahlt; ab dem freiwilligen Ruhestand wird Fonds A ohne Rendite gleichmäßig verbraucht, Fonds B wächst mit der Rendite weiter und erreicht beim gesetzlichen Ruhestand genau die Summe von Fonds B. Nur zur Veranschaulichung.',
  chartNoteZero: 'Negative Rendite: Darstellung ohne Rendite – Fonds A wird n Jahre bespart, Fonds B n + m Jahre; ab dem freiwilligen Ruhestand wird Fonds A gleichmäßig verbraucht. Nur zur Veranschaulichung.',
  chartNA: 'Die Grafik erscheint, wenn alle Altersangaben ganze Zahlen sind und 1 bis 100 Sparjahre ergeben.',
  chartAria: 'Säulendiagramm: Stand von Fonds A und Fonds B am Jahresende, Alter {from} bis {to}. Höchster Gesamtstand {max} €.',
  tableToggle: 'Jahresübersicht',
  tableCols: ['Alter', 'Fonds A', 'Fonds B', 'Summe'],
  scenTitle: 'Szenarien im Vergleich',
  scenDesc: 'Ausgehend von den in Schritt 5 tatsächlich verwendeten Werten für Fonds A und Fonds B (bei automatischer Übernahme sind das die Ergebnisse aus Schritt 1 und 4) werden das Alter beim freiwilligen Ruhestand und die Entnahmerate variiert: Ein in Schritt 5 von Hand geänderter Fonds A wird im Verhältnis der Jahre bis zur gesetzlichen Rente umgerechnet, ein von Hand geänderter Fonds B umgekehrt proportional zur Entnahmerate; nicht geänderte Fonds werden wie in Schritt 1 und 4 neu berechnet. Die monatliche Sparrate ergibt sich mit aktuellem Alter, gesetzlichem Rentenalter und Rendite aus Schritt 5.',
  scenAge: 'Ruhestand mit {v}',
  scenRate: 'Entnahme {v} %',
  scenTotal: '{v} € / Monat',
  scenFunds: 'A {a} € · B {b} €',
  scenCurrent: 'aktuell',
  live: 'Monatliche Sparrate für beide Fonds zusammen: {v} €',
}

export const dicts: Record<Lang, Dict> = { zh, de }

export function tpl(s: string, p: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (all, k: string) => (k in p ? String(p[k]) : all))
}

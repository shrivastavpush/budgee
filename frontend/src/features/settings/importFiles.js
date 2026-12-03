// Small CSV files the import dialog hands out: a template to fill in, and the rows
// that couldn't be read so they can be fixed in a spreadsheet.
const save = (name, text) => {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`

export const downloadTemplate = () =>
  save(
    'budgee-import-template.csv',
    [
      'Date,Category,Amount,Note,Type',
      '03/04/2024,Food,250.00,Lunch with Asha,expense',
      '05/04/2024,Salary,50000,April salary,income',
    ].join('\n')
  )

export const downloadSkipped = (skipped) =>
  save(
    'budgee-rows-not-imported.csv',
    ['Row,Why', ...skipped.map((s) => `${s.line},${cell(s.reason)}`)].join('\n')
  )

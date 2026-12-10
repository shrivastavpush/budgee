const test = require('node:test')
const assert = require('node:assert/strict')
const xlsx = require('xlsx')
const { parseTransactions, parseDate, parseAmount } = require('./import.parser')

const csv = (text, opts) => parseTransactions(Buffer.from(text), opts)
const day = (d) => d.toISOString().slice(0, 10)

test('parseDate: day-first by default, month-first only when proven, text months', () => {
  assert.equal(day(parseDate('03/04/2024', 'dmy')), '2024-04-03')
  assert.equal(day(parseDate('03/04/2024', 'mdy')), '2024-03-04')
  assert.equal(day(parseDate('2024-04-03')), '2024-04-03')
  assert.equal(day(parseDate('3 Apr 2024')), '2024-04-03')
  assert.equal(day(parseDate('Apr 3, 2024')), '2024-04-03')
  assert.equal(day(parseDate(45385)), '2024-04-03') // Excel serial
  assert.equal(parseDate('31/02/2024', 'dmy'), null)
  assert.equal(parseDate('nope'), null)
})

test('parseAmount: currency, grouping, brackets and Cr/Dr', () => {
  assert.deepEqual(parseAmount('₹1,23,456.50'), {
    value: 123456.5,
    negative: false,
    side: null,
  })
  assert.equal(parseAmount('(450)').negative, true)
  assert.equal(parseAmount('-450').negative, true)
  assert.equal(parseAmount('450 Dr').side, 'dr')
  assert.equal(parseAmount('abc'), null)
})

test('finds columns by header and treats everything as uniform rows', () => {
  const out = csv(
    'Txn Date,Description,Category,Amount (INR)\n03/04/2024,Lunch with Asha,FOOD,"1,200.50"\n04/04/2024,Bus,  travel ,40\n'
  )
  assert.equal(out.rows.length, 2)
  assert.deepEqual(
    { ...out.rows[0], date: day(out.rows[0].date) },
    {
      line: 2,
      type: 'expense',
      guessed: true,
      name: 'Food',
      amountCents: 120050,
      date: '2024-04-03',
      note: 'Lunch with Asha',
    }
  )
  assert.equal(out.rows[1].name, 'Travel')
})

test('works out income vs expense from debit/credit columns and from signs', () => {
  const dc = csv(
    'Date,Particulars,Debit,Credit\n01/05/2024,Rent,9000,\n02/05/2024,Salary,,50000\n'
  )
  assert.deepEqual(
    dc.rows.map((r) => r.type),
    ['expense', 'income']
  )
  const signed = csv(
    'Date,Amount,Description\n2024-05-01,-300,Tea\n2024-05-02,900,Refund\n'
  )
  assert.deepEqual(
    signed.rows.map((r) => r.type),
    ['expense', 'income']
  )
  const none = csv('Date,Amount,Category\n2024-05-01,300,Tea\n', {
    defaultType: 'income',
  })
  assert.equal(none.rows[0].type, 'income')
})

test('skips unreadable rows with a reason and rejects files without headers', () => {
  const out = csv(
    'Date,Amount\nsoon,100\n2024-05-01,abc\n2024-05-01,0\n2024-05-02,10\n'
  )
  assert.equal(out.rows.length, 1)
  assert.deepEqual(
    out.skipped.map((s) => s.line),
    [2, 3, 4]
  )
  assert.match(csv('a,b\n1,2\n').error, /columns/)
})

test('reads xlsx, including our own export layout', () => {
  const ws = xlsx.utils.json_to_sheet([
    {
      Category: 'Food',
      'Amount (INR)': 250,
      Date: new Date(Date.UTC(2024, 3, 3)),
      Note: 'x',
    },
  ])
  const wb = xlsx.utils.book_new()
  xlsx.utils.book_append_sheet(wb, ws, 'Expense')
  const out = parseTransactions(
    xlsx.write(wb, { bookType: 'xlsx', type: 'buffer' })
  )
  assert.equal(day(out.rows[0].date), '2024-04-03')
  assert.equal(out.rows[0].amountCents, 25000)
  assert.equal(out.rows[0].note, 'x')
})

test('keeps the rupee sign in CSV files', () => {
  const out = csv('Date,Amount\n2024-05-01,"₹1,500"\n')
  assert.equal(out.rows[0].amountCents, 150000)
})

test('splits a bank narration into a short category and the full text as the note', () => {
  const out = csv(
    'Date,Narration,Debit,Credit\n01/05/2024,UPI-SWIGGY-4521@ybl-Dinner,350,\n02/05/2024,NEFT-ACME LABS PVT-REF 99887,,5000\n03/05/2024,SALARY MAY,,80000\n'
  )
  assert.deepEqual(
    out.rows.map((r) => r.name),
    ['Food', 'Acme Labs', 'Salary']
  )
  assert.equal(out.rows[0].note, 'UPI-SWIGGY-4521@ybl-Dinner')
})

test('asks for a column mapping when headers are not recognised, and honours one', () => {
  const file = 'When,Paid,What\n01/05/2024,250,Chai\n'
  const need = csv(file)
  assert.deepEqual(need.needsMapping.headers, ['When', 'Paid', 'What'])
  const out = csv(file, { mapping: { date: 0, amount: 1, name: 2 } })
  assert.equal(out.rows[0].amountCents, 25000)
  assert.equal(out.rows[0].name, 'Chai')
})

test('narration categories follow the row type', () => {
  const { categoryFromText } = require('./import.categorize')
  assert.equal(categoryFromText('Interest paid', 'income'), 'Interest')
  assert.equal(categoryFromText('Salary Nov', 'income'), 'Salary')
  assert.equal(categoryFromText('Salary Nov', 'expense'), 'Salary Nov')
  assert.equal(categoryFromText('Rent march', 'income'), 'Rental income')
  assert.equal(categoryFromText('Rent march', 'expense'), 'Rent')
})

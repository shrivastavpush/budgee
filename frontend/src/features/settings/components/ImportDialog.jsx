import { useRef, useState } from 'react'
import { api, API_PATHS, errorMessage } from '@/shared/api'
import { useCategories } from '@/features/category/hooks/useCategories'
import { startImport } from '../importJob'
import { downloadSkipped, downloadTemplate } from '../importFiles'
import { IconUpload } from '@/shared/utils/icons'
import Modal from '@/shared/ui/Modal'
import Button from '@/shared/ui/Button'
import Money from '@/shared/ui/Money'
import { SearchableSelect } from '@/shared/ui/primitives/searchable-select'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import { formatDate } from '@/shared/utils/dateFormat.js'
import { pluralize } from '@/shared/utils/plural.js'

const TYPES = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
]

const day = (ymd) => formatDate(`${ymd}T00:00:00Z`, 'full', { timeZone: 'UTC' })

const ROW_CAP = 200

// Only what the user actually changed goes to the server.
const cleanEdits = (edits) =>
  Object.fromEntries(
    Object.entries(edits)
      .map(([line, e]) => [
        line,
        {
          ...(e.skip && { skip: true }),
          ...(e.type && { type: e.type }),
          ...(e.name?.trim() && { name: e.name.trim() }),
        },
      ])
      .filter(([, e]) => Object.keys(e).length)
  )

const Stat = ({ label, children }) => (
  <div className="flex items-baseline justify-between gap-4 text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className="text-right font-medium">{children}</span>
  </div>
)

// Pick a CSV or Excel file, see what Budgee understood (columns, date range, totals, new
// categories, repeats) and only then import. The server does the reading, so the preview
// and the import always agree.
const ImportDialog = ({ onClose }) => {
  const input = useRef(null)
  const [file, setFile] = useState(null)
  const [type, setType] = useState('expense')
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // Row edits keyed by file line: { name, type, skip }. Sent with the import.
  const [edits, setEdits] = useState({})
  const [showAll, setShowAll] = useState(false)
  // Set when the file's headers weren't recognised: the user picks the columns.
  const [needsMap, setNeedsMap] = useState(null)
  const [mapping, setMapping] = useState({})
  const { items: categories } = useCategories()

  const edit = (line, patch) =>
    setEdits((e) => ({ ...e, [line]: { ...e[line], ...patch } }))

  const send = (mode, f = file, t = type, map = mapping) => {
    const form = new FormData()
    form.append('file', f)
    if (Object.keys(map).length) form.append('mapping', JSON.stringify(map))
    return api.post(`${API_PATHS.IMPORT}?mode=${mode}&type=${t}`, form)
  }

  const read = async (f, t = type, map = mapping) => {
    setBusy(true)
    setError('')
    setPreview(null)
    setNeedsMap(null)
    setEdits({})
    try {
      const { data } = await send('preview', f, t, map)
      setPreview(data)
      // A likely repeat starts unticked; the user decides.
      setEdits(
        Object.fromEntries(
          data.rows.filter((r) => r.maybe).map((r) => [r.line, { skip: true }])
        )
      )
    } catch (e) {
      const body = e.response?.data
      if (body?.code === 'NEEDS_MAPPING') setNeedsMap(body.needsMapping)
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const choose = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setFile(f)
    setMapping({})
    read(f, type, {})
  }

  const changeType = (t) => {
    setType(t)
    if (file) read(file, t)
  }

  // Hands the file to the background job and closes: the dialog isn't needed to finish.
  const commit = () => {
    startImport(file, type, live.count, cleanEdits(edits), mapping)
    onClose()
  }

  const rows = (preview?.rows ?? []).map((r) => ({
    ...r,
    ...edits[r.line],
    skip: Boolean(edits[r.line]?.skip),
  }))
  const live = { count: 0, income: 0, expense: 0 }
  for (const r of rows) {
    if (r.skip) continue
    live.count++
    live[r.type] += r.amount
  }
  const suggestions = (kind) => categories.filter((c) => c.type === kind)

  // What the user should know before importing: what we guessed and what we left out.
  const notices = []
  if (preview) {
    const p = preview
    if (p.dateOrder)
      notices.push([
        'info',
        p.dateOrder === 'dmy'
          ? 'Dates like 03/04/2024 were read as day/month/year (3 April).'
          : 'Dates like 03/04/2024 were read as month/day/year (4 March).',
      ])
    if (p.signed && p.income.count && p.expense.count)
      notices.push([
        'info',
        'Negative amounts are counted as expenses and positive ones as income.',
      ])
    if (p.assumed)
      notices.push([
        'warn',
        `${p.assumed} row${p.assumed === 1 ? " doesn't" : "s don't"} say income or expense, so ${p.assumed === 1 ? "it's" : "they're"} counted as ${p.defaultType}. Change the choice above if that's wrong.`,
      ])
    const maybes = rows.filter((r) => r.maybe).length
    if (maybes)
      notices.push([
        'warn',
        `${maybes} row${maybes === 1 ? ' looks' : 's look'} like a payment you already have (same amount, within a day). ${maybes === 1 ? 'It is' : 'They are'} unticked; tick ${maybes === 1 ? 'it' : 'them'} to import anyway.`,
      ])
    if (p.skippedCount) {
      const first = p.skipped[0]
      notices.push([
        'warn',
        `${pluralize(p.skippedCount, 'row')} will be left out because ${p.skippedCount === 1 ? 'it' : 'they'} can't be read (row ${first.line}: ${first.reason.toLowerCase()}).`,
      ])
    }
    if (p.toImport === 0 && p.duplicates)
      notices.push([
        'info',
        'Everything in this file is already in Budgee, so there is nothing new to import.',
      ])
    if (p.split)
      notices.push([
        'info',
        'Descriptions were split: a short category, with the full text kept as the note.',
      ])
    notices.push(['info', 'Nothing is saved until you tap Import.'])
  }
  return (
    <Modal
      isOpen
      onClose={onClose}
      icon={IconUpload}
      title="Import transactions"
      description="From a CSV or Excel file, including Budgee's own exports."
    >
      <input
        ref={input}
        type="file"
        accept=".csv,.xlsx"
        className="hidden"
        onChange={choose}
      />
      <div className="space-y-4">
        <Button
          variant="outline"
          type="button"
          isLoading={busy && !preview}
          onClick={() => input.current?.click()}
        >
          {file ? `Change file (${file.name})` : 'Choose a CSV or Excel file'}
        </Button>

        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">
            Rows that don't say income or expense are treated as
          </p>
          <SegmentedControl
            label="Default type"
            options={TYPES}
            value={type}
            onChange={changeType}
            disabled={busy}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-[var(--expense-color)]">
            {error}
          </p>
        )}

        {needsMap && (
          <div className="space-y-3 rounded-control bg-surface-container p-4">
            {[
              ['date', 'Date', true],
              ['amount', 'Amount', true],
              ['name', 'Category or description', false],
              ['note', 'Note', false],
              ['type', 'Income / expense', false],
            ].map(([field, label, required]) => (
              <div key={field} className="flex items-center gap-3 text-sm">
                <span className="w-40 shrink-0 text-muted-foreground">
                  {label}
                  {required && ' *'}
                </span>
                <SearchableSelect
                  size="sm"
                  aria-label={label}
                  className="min-w-0 flex-1"
                  searchable={false}
                  value={String(mapping[field] ?? '')}
                  options={[
                    { value: '', label: required ? 'Choose…' : 'None' },
                    ...needsMap.headers.map((h, i) => ({
                      value: String(i),
                      label: h || `Column ${i + 1}`,
                    })),
                  ]}
                  onChange={(v) =>
                    setMapping((m) => {
                      const next = { ...m }
                      if (v === '') delete next[field]
                      else next[field] = Number(v)
                      return next
                    })
                  }
                />
              </div>
            ))}
            <Button
              type="button"
              disabled={
                busy ||
                mapping.date === undefined ||
                mapping.amount === undefined
              }
              onClick={() => read(file)}
            >
              Use these columns
            </Button>
          </div>
        )}

        {preview && (
          <div className="space-y-3 rounded-control bg-surface-container p-4">
            <Stat label="Ready to import">{live.count} rows</Stat>
            {preview.range && (
              <Stat label="Dates">
                {day(preview.range.from)}
                {preview.range.from !== preview.range.to &&
                  ` – ${day(preview.range.to)}`}
              </Stat>
            )}
            {live.expense > 0 && (
              <Stat label="Expenses">
                <Money value={live.expense} plain />
              </Stat>
            )}
            {live.income > 0 && (
              <Stat label="Income">
                <Money value={live.income} plain />
              </Stat>
            )}
            {preview.newCategories.length > 0 && (
              <Stat label="New categories">
                {preview.newCategories.slice(0, 4).join(', ')}
                {preview.newCategories.length > 4 &&
                  ` +${preview.newCategories.length - 4}`}
              </Stat>
            )}
            {preview.duplicates > 0 && (
              <Stat label="Already in Budgee">
                {preview.duplicates} skipped
              </Stat>
            )}
            {rows.length > 0 && (
              <>
                <p className="border-t border-border pt-3 text-xs text-muted-foreground">
                  Change a category, flip income or expense, or untick a row.
                  Category changes are remembered for next time.
                </p>
                {suggestions('expense').length + suggestions('income').length >
                  0 &&
                  ['expense', 'income'].map((k) => (
                    <datalist key={k} id={`import-${k}`}>
                      {suggestions(k).map((c) => (
                        <option key={c.id} value={c.name} />
                      ))}
                    </datalist>
                  ))}
                <ul className="max-h-72 divide-y divide-border overflow-y-auto text-xs">
                  {rows.slice(0, showAll ? undefined : ROW_CAP).map((r) => (
                    <li
                      key={r.line}
                      className={`flex items-center gap-2 py-1.5 ${r.skip ? 'opacity-40' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={!r.skip}
                        aria-label={`Include row ${r.line}`}
                        onChange={(e) =>
                          edit(r.line, { skip: !e.target.checked })
                        }
                        className="size-4 shrink-0 accent-[var(--accent)]"
                      />
                      <span className="w-16 shrink-0 text-muted-foreground">
                        {day(r.date)}
                      </span>
                      <input
                        value={r.name}
                        list={`import-${r.type}`}
                        maxLength={100}
                        aria-label={`Category for row ${r.line}`}
                        title={r.note || undefined}
                        disabled={r.skip}
                        onChange={(e) => edit(r.line, { name: e.target.value })}
                        className="min-w-0 flex-1 rounded-control border border-transparent bg-transparent px-1.5 py-1 outline-none hover:border-border focus-visible:border-ring"
                      />
                      {r.maybe && (
                        <span className="shrink-0 rounded-full bg-[color-mix(in_srgb,var(--warn-color)_14%,transparent)] px-1.5 py-0.5 text-[0.6875rem] font-medium text-[var(--warn-color)]">
                          Maybe repeat
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={r.skip}
                        aria-label={`${r.type === 'income' ? 'Income' : 'Expense'}, tap to switch`}
                        onClick={() =>
                          edit(r.line, {
                            type: r.type === 'income' ? 'expense' : 'income',
                          })
                        }
                        className={`shrink-0 cursor-pointer rounded-control px-1.5 py-1 font-medium ${
                          r.type === 'income'
                            ? 'text-[var(--income-color)]'
                            : 'text-[var(--expense-color)]'
                        }`}
                      >
                        {r.type === 'income' ? '+' : '−'}
                        <Money value={r.amount} plain />
                      </button>
                    </li>
                  ))}
                </ul>
                {rows.length > ROW_CAP && !showAll && (
                  <button
                    type="button"
                    onClick={() => setShowAll(true)}
                    className="cursor-pointer text-xs font-medium text-primary hover:underline"
                  >
                    Show all {rows.length} rows
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {preview?.skippedCount > 0 && (
          <button
            type="button"
            onClick={() => downloadSkipped(preview.skipped)}
            className="cursor-pointer text-xs font-medium text-primary hover:underline"
          >
            Download the {preview.skippedCount} rows that can't be read (CSV)
          </button>
        )}

        {notices.length > 0 && (
          <ul className="space-y-2">
            {notices.map(([tone, text]) => (
              <li
                key={text}
                className={`rounded-control px-3 py-2 text-xs ${
                  tone === 'warn'
                    ? 'bg-[color-mix(in_srgb,var(--warn-color)_12%,transparent)] text-[var(--warn-color)]'
                    : 'bg-accent-soft text-foreground'
                }`}
              >
                {text}
              </li>
            ))}
          </ul>
        )}

        <Button
          type="button"
          disabled={!preview || live.count === 0}
          onClick={commit}
        >
          {live.count
            ? `Import ${pluralize(live.count, 'transaction')}`
            : 'Import'}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Saving continues in the background; keep Budgee open until it says
          synced.
        </p>
        <p className="text-center text-xs text-muted-foreground">
          Needs a header row with at least Date and Amount. Category, Note, Type
          or Debit/Credit columns are picked up automatically.{' '}
          <button
            type="button"
            onClick={downloadTemplate}
            className="cursor-pointer font-medium text-primary hover:underline"
          >
            Download a template
          </button>
        </p>
      </div>
    </Modal>
  )
}

export default ImportDialog

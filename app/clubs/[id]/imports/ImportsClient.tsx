'use client';

import { useMemo, useState } from 'react';
import { parseCsvText } from '@/ingest/csv';
import { importPreviewSchema, mappingSchema } from '@/lib/schemas/imports';
import { Card, CardBody, CardHeader, CardTitle, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import type { AiMappingResult } from '@/app/api/clubs/[id]/imports/ai-map/route';

const canonicalColumns = [
  'player_email',
  'booking_type',
  'program_name',
  'start_at',
  'end_at',
  'court_number',
  'capacity',
  'enrolled',
  'waitlist',
  'price',
  'status',
  'is_prime_time',
] as const;

const PLAYER_FIELDS = new Set(['first_name', 'last_name', 'email', 'phone', 'member_status', 'skill_rating', 'joined_at']);
const BOOKING_FIELDS = new Set(canonicalColumns as unknown as string[]);
const ALL_CANONICAL = [...PLAYER_FIELDS, ...BOOKING_FIELDS];

function confidenceDot(level: AiMappingResult['confidence'][string] | undefined) {
  if (!level || level === 'none') return null;
  const colors = { high: 'bg-emerald-400', medium: 'bg-amber-400', low: 'bg-red-400' };
  const labels = { high: 'High confidence', medium: 'Medium confidence', low: 'Low confidence' };
  return (
    <span
      className={`inline-block h-2 w-2 rounded-full ${colors[level]}`}
      title={labels[level]}
    />
  );
}

function DetectedTypeBadge({ type }: { type: AiMappingResult['detectedType'] }) {
  const config = {
    players: { label: 'Players CSV', color: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10' },
    bookings: { label: 'Bookings CSV', color: 'text-cyan-400 border-cyan-500/40 bg-cyan-500/10' },
    mixed: { label: 'Players + Bookings', color: 'text-violet-400 border-violet-500/40 bg-violet-500/10' },
    unknown: { label: 'Unknown format', color: 'text-[var(--text-muted)] border-[var(--border-subtle)] bg-[var(--bg-elev-2)]' },
  };
  const { label, color } = config[type] ?? config.unknown;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${color}`}>
      {label}
    </span>
  );
}

export default function ImportsClient({ clubId }: { clubId: string }) {
  const { pushToast } = useToast();

  const [fileName, setFileName] = useState('');
  const [csvText, setCsvText] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [previewRows, setPreviewRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});

  const [aiResult, setAiResult] = useState<AiMappingResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importDone, setImportDone] = useState<{ count: number; type: string } | null>(null);

  const canMap = headers.length > 0;

  const mappingCoverage = useMemo(() => {
    const mapped = ALL_CANONICAL.filter((col) => mapping[col]);
    return `${mapped.length}/${ALL_CANONICAL.length}`;
  }, [mapping]);

  const onFileSelected = async (file: File) => {
    const text = await file.text();
    setFileName(file.name);
    setCsvText(text);
    setAiResult(null);

    const parsed = importPreviewSchema.safeParse({ fileName: file.name, text });
    if (!parsed.success) {
      pushToast(parsed.error.issues[0]?.message ?? 'Invalid file', 'error');
      return;
    }

    const csv = parseCsvText(text);
    setHeaders(csv.headers);
    setPreviewRows(csv.rows.slice(0, 8));

    // Basic exact-match auto-mapping as starting point
    const nextMapping: Record<string, string> = {};
    ALL_CANONICAL.forEach((col) => {
      const suggested = csv.headers.find((h) => h.toLowerCase() === col);
      if (suggested) nextMapping[col] = suggested;
    });
    setMapping(nextMapping);
    pushToast('CSV loaded — click "AI Map Columns" for smart mapping', 'success');
  };

  const runAiMapping = async () => {
    if (!headers.length) return;
    setAiLoading(true);
    try {
      const res = await fetch(`/api/clubs/${clubId}/imports/ai-map`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headers, sampleRows: previewRows }),
      });
      if (!res.ok) throw new Error('AI mapping failed');
      const result: AiMappingResult = await res.json();
      setAiResult(result);
      // Apply AI mapping (merge over existing)
      setMapping((prev) => {
        const next = { ...prev };
        Object.entries(result.mapping).forEach(([field, header]) => {
          if (header) next[field] = header;
        });
        return next;
      });
      pushToast('AI mapping applied — review and adjust below', 'success');
    } catch {
      pushToast('AI mapping failed. Try again or map manually.', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const onSaveMapping = () => {
    const parsed = mappingSchema.safeParse(mapping);
    if (!parsed.success) {
      pushToast('Mapping invalid', 'error');
      return;
    }
    pushToast(`Mapping saved (${mappingCoverage} columns mapped)`, 'success');
  };

  const onRunImport = async () => {
    if (!previewRows.length || importing) return;
    // Re-parse all rows (previewRows is only first 8, we need all)
    const { parseCsvText } = await import('@/ingest/csv');
    const allRows = parseCsvText(csvText).rows;
    const type = aiResult?.detectedType === 'players' ? 'players' : 'bookings';
    setImporting(true);
    try {
      const res = await fetch(`/api/clubs/${clubId}/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: allRows, mapping, type }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || 'Import failed');
      }
      const { importedCount } = await res.json();
      setImportDone({ count: importedCount, type });
      pushToast(`${importedCount} rows imported successfully`, 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Import failed', 'error');
    } finally {
      setImporting(false);
    }
  };

  // Group canonical columns by section
  const playerCols = ALL_CANONICAL.filter((c) => PLAYER_FIELDS.has(c));
  const bookingCols = ALL_CANONICAL.filter((c) => BOOKING_FIELDS.has(c));

  return (
    <div className="space-y-5 animate-[fadeIn_220ms_ease-out]">
      {/* Upload */}
      <Card variant="elevated">
        <CardHeader>
          <CardTitle>Import Your Data</CardTitle>
          <p className="mt-1 text-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Upload a CSV — our AI will detect and map your columns automatically
          </p>
        </CardHeader>
        <CardBody className="space-y-4">
          <label className="block space-y-1 text-sm">
            <span className="text-[var(--text-muted)]">CSV file</span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void onFileSelected(file);
              }}
              className="ops-control"
            />
          </label>
          {fileName && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
              <span>📄 {fileName}</span>
              {csvText && <span>{csvText.length.toLocaleString()} chars · {previewRows.length} rows preview</span>}
            </div>
          )}

          {canMap && (
            <button
              onClick={() => void runAiMapping()}
              disabled={aiLoading}
              className="flex items-center gap-2 rounded-lg border border-[color:rgba(0,212,255,0.4)] bg-[color:rgba(0,212,255,0.1)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-cyan)] transition-all hover:bg-[color:rgba(0,212,255,0.18)] disabled:opacity-60"
            >
              {aiLoading ? (
                <>
                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--accent-cyan)] border-t-transparent" />
                  Analysing your CSV…
                </>
              ) : (
                <>
                  ✦ AI Map Columns
                </>
              )}
            </button>
          )}
        </CardBody>
      </Card>

      {/* AI result summary */}
      {aiResult && (
        <Card variant="elevated">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>AI Analysis</CardTitle>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{aiResult.detectedTypeReason}</p>
              </div>
              <DetectedTypeBadge type={aiResult.detectedType} />
            </div>
          </CardHeader>
          <CardBody className="space-y-3">
            <p className="text-sm text-[var(--text-muted)]">{aiResult.notes}</p>
            {aiResult.cleaningNotes.length > 0 && (
              <div className="space-y-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-amber-400">Data quality notes</p>
                <ul className="space-y-1">
                  {aiResult.cleaningNotes.map((note, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-[var(--text-muted)]">
                      <span className="mt-0.5 text-amber-400">⚠</span>
                      {note}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardBody>
        </Card>
      )}

      {/* Column Mapping */}
      {canMap && (
        <Card variant="elevated">
          <CardHeader className="flex items-center justify-between">
            <div>
              <CardTitle>Column Mapping</CardTitle>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {aiResult ? 'AI suggested — review and adjust as needed · ' : 'Manual mapping · '}
                <span className="font-semibold text-[var(--accent-cyan)]">{mappingCoverage}</span> mapped
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={onSaveMapping} className="ops-btn ops-btn-secondary">
                Save Mapping
              </button>
              <button
                onClick={() => void onRunImport()}
                disabled={importing}
                className="ops-btn ops-btn-primary flex items-center gap-2"
              >
                {importing ? (
                  <>
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Importing…
                  </>
                ) : (
                  `Import ${previewRows.length > 0 ? `(${csvText.split('\n').filter(Boolean).length - 1} rows)` : 'Data'}`
                )}
              </button>
            </div>
          </CardHeader>

          <CardBody className="space-y-4 overflow-y-auto">
            {/* Player fields */}
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">Player fields</p>
              <div className="grid gap-2 md:grid-cols-2">
                {playerCols.map((col) => (
                  <MappingRow
                    key={col}
                    field={col}
                    headers={headers}
                    value={mapping[col] ?? ''}
                    confidence={aiResult?.confidence[col]}
                    onChange={(v) => setMapping((m) => ({ ...m, [col]: v }))}
                  />
                ))}
              </div>
            </div>

            {/* Booking fields */}
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">Booking fields</p>
              <div className="grid gap-2 md:grid-cols-2">
                {bookingCols.map((col) => (
                  <MappingRow
                    key={col}
                    field={col}
                    headers={headers}
                    value={mapping[col] ?? ''}
                    confidence={aiResult?.confidence[col]}
                    onChange={(v) => setMapping((m) => ({ ...m, [col]: v }))}
                  />
                ))}
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Import success */}
      {importDone && (
        <div className="flex items-center gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-4">
          <span className="h-2 w-2 rounded-full bg-emerald-400 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-emerald-300">
              {importDone.count} rows imported successfully
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Head to{' '}
              <a href={`/clubs/${clubId}/players`} className="underline hover:text-[var(--text-primary)]">Players</a>{' '}
              or{' '}
              <a href={`/clubs/${clubId}/dashboard`} className="underline hover:text-[var(--text-primary)]">Dashboard</a>{' '}
              to see your data.
            </p>
          </div>
        </div>
      )}

      {/* Raw preview */}
      {previewRows.length > 0 && (
        <Card variant="elevated">
          <CardHeader>
            <CardTitle>Raw Preview</CardTitle>
            <p className="text-xs text-[var(--text-muted)]">First {previewRows.length} rows of your file</p>
          </CardHeader>
          <CardBody>
            <div className="max-h-[380px] overflow-auto">
              <Table>
                <THead>
                  <TR>
                    {headers.map((h) => (
                      <TH key={h} className="sticky top-0 z-[2]">
                        <span>{h}</span>
                        {aiResult && mapping[Object.keys(mapping).find((k) => mapping[k] === h) ?? ''] === h && (
                          <span className="ml-1 text-[10px] text-[var(--accent-cyan)]">✓</span>
                        )}
                      </TH>
                    ))}
                  </TR>
                </THead>
                <TBody>
                  {previewRows.map((row, i) => (
                    <TR key={i}>
                      {headers.map((h) => (
                        <TD key={`${i}-${h}`}>{row[h]}</TD>
                      ))}
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}

function MappingRow({
  field,
  headers,
  value,
  confidence,
  onChange,
}: {
  field: string;
  headers: string[];
  value: string;
  confidence?: AiMappingResult['confidence'][string];
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] px-3 py-2 text-sm">
      <div className="flex items-center gap-1.5 min-w-0">
        {confidence && confidence !== 'none' && confidenceDot(confidence)}
        <span className="font-mono text-xs text-[var(--text-muted)] truncate">{field}</span>
      </div>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="ops-control min-w-[180px] max-w-[220px]"
      >
        <option value="">(not mapped)</option>
        {headers.map((h) => (
          <option key={h} value={h}>{h}</option>
        ))}
      </select>
    </label>
  );
}

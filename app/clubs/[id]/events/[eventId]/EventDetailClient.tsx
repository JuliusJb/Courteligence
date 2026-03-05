'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { addWalkIn, getEventDetail, markAllAbsent, updateAttendanceStatus } from '@/lib/api/events';
import { getPlayers } from '@/lib/api/players';
import { createCoachTask, executeCoachAction, trackCoachInteraction } from '@/lib/api/coach';
import { EventDetailPayload, AttendanceStatus, Player } from '@/lib/types/entities';
import { formatCurrency, formatDateTime } from '@/lib/utils/format';
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  Modal,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from '@/components/ui';
import { addWalkInSchema, quickCreateWalkInSchema } from '@/lib/schemas/attendance';
import { useToast } from '@/components/ui/Toast';

const attendanceStatuses: AttendanceStatus[] = ['present', 'absent', 'late', 'left_early'];

interface EventDetailClientProps {
  clubId: string;
  eventId: string;
}

type RosterFilter = 'all' | 'no_show' | 'walk_in' | 'high_value';

interface UndoSnapshot {
  rows: Array<{ attendanceId: string; status: AttendanceStatus }>;
  expiresAt: number;
}

function statusVariant(status: AttendanceStatus) {
  if (status === 'present') return 'success';
  if (status === 'absent') return 'danger';
  if (status === 'late') return 'warning';
  return 'info';
}

export default function EventDetailClient({ clubId, eventId }: EventDetailClientProps) {
  const { pushToast } = useToast();

  const [detail, setDetail] = useState<EventDetailPayload | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);

  const [openWalkIn, setOpenWalkIn] = useState(false);
  const [openConfirmAbsent, setOpenConfirmAbsent] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedPlayerId, setSelectedPlayerId] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');

  const [selectedAttendanceIds, setSelectedAttendanceIds] = useState<string[]>([]);
  const [rosterFilter, setRosterFilter] = useState<RosterFilter>('all');
  const [rosterSearch, setRosterSearch] = useState('');
  const [undoSnapshot, setUndoSnapshot] = useState<UndoSnapshot | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const [eventPayload, playerPayload] = await Promise.all([getEventDetail(clubId, eventId), getPlayers(clubId)]);

    setDetail(eventPayload);
    setPlayers(playerPayload);
    setLoading(false);
  }, [clubId, eventId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!undoSnapshot) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setUndoSnapshot(null);
    }, Math.max(0, undoSnapshot.expiresAt - Date.now()));

    return () => window.clearTimeout(timeout);
  }, [undoSnapshot]);

  const filteredPlayers = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    if (!normalized) {
      return players.slice(0, 20);
    }

    return players
      .filter((player) => {
        const name = `${player.firstName} ${player.lastName}`.toLowerCase();
        return name.includes(normalized) || player.email.toLowerCase().includes(normalized);
      })
      .slice(0, 20);
  }, [players, search]);

  const rosterRows = useMemo(() => {
    if (!detail) {
      return [];
    }

    const text = rosterSearch.trim().toLowerCase();

    return detail.roster.filter((row) => {
      if (rosterFilter === 'no_show' && row.attendanceStatus !== 'absent') {
        return false;
      }
      if (rosterFilter === 'walk_in' && row.source !== 'walk_in') {
        return false;
      }
      if (rosterFilter === 'high_value' && (row.bookingPrice ?? 0) < 40) {
        return false;
      }

      if (!text) {
        return true;
      }

      return (
        row.playerName.toLowerCase().includes(text) ||
        row.playerEmail.toLowerCase().includes(text)
      );
    });
  }, [detail, rosterFilter, rosterSearch]);

  const noShowCount = useMemo(
    () => detail?.roster.filter((row) => row.attendanceStatus === 'absent').length ?? 0,
    [detail]
  );

  const onStatusChange = async (attendanceId: string, status: AttendanceStatus) => {
    await updateAttendanceStatus(clubId, eventId, attendanceId, status);
    pushToast('Attendance status updated', 'success');
    await refresh();
  };

  const toggleSelect = (attendanceId: string) => {
    setSelectedAttendanceIds((current) =>
      current.includes(attendanceId)
        ? current.filter((id) => id !== attendanceId)
        : [...current, attendanceId]
    );
  };

  const selectVisible = () => {
    setSelectedAttendanceIds(rosterRows.map((row) => row.attendanceId));
  };

  const clearSelected = () => {
    setSelectedAttendanceIds([]);
  };

  const applyBatchStatus = async (status: AttendanceStatus) => {
    if (!detail || selectedAttendanceIds.length === 0) {
      pushToast('Select at least one attendee', 'error');
      return;
    }

    const selectedRows = detail.roster.filter((row) => selectedAttendanceIds.includes(row.attendanceId));
    const snapshot: UndoSnapshot = {
      rows: selectedRows.map((row) => ({
        attendanceId: row.attendanceId,
        status: row.attendanceStatus,
      })),
      expiresAt: Date.now() + 15000,
    };

    await Promise.all(
      selectedRows.map((row) => updateAttendanceStatus(clubId, eventId, row.attendanceId, status))
    );

    setUndoSnapshot(snapshot);
    pushToast(`Updated ${selectedRows.length} attendees`, 'success');
    setSelectedAttendanceIds([]);

    await trackCoachInteraction(clubId, 'attendance_batch_update', {
      eventId,
      count: selectedRows.length,
      status,
    }).catch(() => undefined);

    await refresh();
  };

  const undoBatchUpdate = async () => {
    if (!undoSnapshot) {
      return;
    }

    await Promise.all(
      undoSnapshot.rows.map((row) => updateAttendanceStatus(clubId, eventId, row.attendanceId, row.status))
    );

    setUndoSnapshot(null);
    pushToast('Batch update undone', 'info');
    await trackCoachInteraction(clubId, 'attendance_batch_undo', { eventId }).catch(() => undefined);
    await refresh();
  };

  const onAddWalkIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const payload = selectedPlayerId ? { playerId: selectedPlayerId } : { firstName, lastName, email };

    const validation = addWalkInSchema.safeParse(payload);
    if (!validation.success) {
      pushToast(validation.error.issues[0]?.message ?? 'Invalid walk-in input', 'error');
      return;
    }

    if (!selectedPlayerId) {
      const quickValidation = quickCreateWalkInSchema.safeParse({ firstName, lastName, email });
      if (!quickValidation.success) {
        pushToast(quickValidation.error.issues[0]?.message ?? 'Invalid quick-create fields', 'error');
        return;
      }
    }

    await addWalkIn(clubId, eventId, validation.data);
    pushToast('Walk-in added', 'success');
    setOpenWalkIn(false);
    setSelectedPlayerId('');
    setFirstName('');
    setLastName('');
    setEmail('');
    await refresh();
  };

  const onMarkAllAbsent = async () => {
    await markAllAbsent(clubId, eventId);
    pushToast('All attendees marked absent', 'info');
    setOpenConfirmAbsent(false);
    await refresh();
  };

  const applyIntervention = async () => {
    if (!detail) {
      return;
    }

    try {
      const execution = await executeCoachAction(clubId, {
        actionType: 'create_program_draft',
        payload: {
          name: 'No-Show Recovery Session',
          type: 'clinic',
          schedule: 'Sat 12:00',
          pricing: 28,
          capacity: 10,
          targetSegment: 'at_risk',
          rationale: `Triggered from event ${detail.event.name} no-show pattern.`,
        },
      });

      pushToast(execution.resultSummary ?? 'Intervention draft created', 'success');
    } catch (error: unknown) {
      pushToast(error instanceof Error ? error.message : 'Could not create intervention draft', 'error');
    }
  };

  const createNoShowTask = async () => {
    try {
      await createCoachTask(clubId, {
        title: `Follow up no-shows for event ${eventId}`,
        relatedEntityType: 'event',
        relatedEntityId: eventId,
      });
      pushToast('Follow-up task created', 'success');
    } catch (error: unknown) {
      pushToast(error instanceof Error ? error.message : 'Could not create task', 'error');
    }
  };

  if (loading || !detail) {
    return <p className="text-sm text-[var(--text-muted)]">Loading event details...</p>;
  }

  return (
    <div className="space-y-5 animate-[fadeIn_220ms_ease-out]">
      <Card variant="elevated">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>{detail.event.name}</CardTitle>
            <p className="mt-1 text-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              {formatDateTime(detail.event.startAt)} - {formatDateTime(detail.event.endAt)}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={() => setOpenWalkIn(true)} className="ops-btn ops-btn-primary">
              Add Walk-In
            </button>
            <button onClick={() => setOpenConfirmAbsent(true)} className="ops-btn ops-btn-danger">
              Mark All Absent
            </button>
          </div>
        </CardHeader>

        <CardBody className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
            <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Booked</p>
            <p className="kpi-value mt-2 text-xl">{detail.stats.booked}</p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
            <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Walk-ins</p>
            <p className="kpi-value mt-2 text-xl">{detail.stats.walkIns}</p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
            <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Present</p>
            <p className="kpi-value mt-2 text-xl text-[var(--success)]">{detail.stats.present}</p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
            <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Absent</p>
            <p className="kpi-value mt-2 text-xl text-[var(--danger)]">{detail.stats.absent}</p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
            <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Late</p>
            <p className="kpi-value mt-2 text-xl text-[var(--warning)]">{detail.stats.late}</p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
            <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Left Early</p>
            <p className="kpi-value mt-2 text-xl">{detail.stats.leftEarly}</p>
          </div>
        </CardBody>
      </Card>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle>Suggested Interventions</CardTitle>
        </CardHeader>
        <CardBody className="grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-4">
            <p className="text-sm font-semibold text-[var(--text-primary)]">No-show recovery intervention</p>
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              {noShowCount > 0
                ? `${noShowCount} no-shows detected. Create a targeted recovery session with one click.`
                : 'No significant no-show risk on this roster right now.'}
            </p>
            <button className="ops-btn ops-btn-primary mt-3 !py-1.5 text-xs" onClick={() => void applyIntervention()}>
              Apply Intervention Draft
            </button>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-4">
            <p className="text-sm font-semibold text-[var(--text-primary)]">Coach follow-up task</p>
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Create a staff task to follow up absent players and track accountability resolution.
            </p>
            <button className="ops-btn ops-btn-secondary mt-3 !py-1.5 text-xs" onClick={() => void createNoShowTask()}>
              Create Follow-Up Task
            </button>
          </div>
        </CardBody>
      </Card>

      <Card variant="elevated">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Roster</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <input
              className="ops-control w-48"
              placeholder="Search roster"
              value={rosterSearch}
              onChange={(event) => setRosterSearch(event.target.value)}
            />
            <select
              className="ops-control w-40"
              value={rosterFilter}
              onChange={(event) => setRosterFilter(event.target.value as RosterFilter)}
            >
              <option value="all">all roster</option>
              <option value="no_show">no-shows</option>
              <option value="walk_in">walk-ins</option>
              <option value="high_value">high-value</option>
            </select>
          </div>
        </CardHeader>
        <CardBody className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button className="ops-btn ops-btn-secondary !py-1.5 text-xs" onClick={selectVisible}>Select Visible</button>
            <button className="ops-btn ops-btn-secondary !py-1.5 text-xs" onClick={clearSelected}>Clear</button>
            <button className="ops-btn ops-btn-primary !py-1.5 text-xs" onClick={() => void applyBatchStatus('present')}>
              Mark Selected Present
            </button>
            <button className="ops-btn ops-btn-secondary !py-1.5 text-xs" onClick={() => void applyBatchStatus('late')}>
              Mark Selected Late
            </button>
            <button className="ops-btn ops-btn-danger !py-1.5 text-xs" onClick={() => void applyBatchStatus('absent')}>
              Mark Selected Absent
            </button>
            <Badge variant="info">Selected {selectedAttendanceIds.length}</Badge>
          </div>

          {undoSnapshot ? (
            <div className="flex items-center justify-between rounded-lg border border-[color:rgba(255,182,72,0.35)] bg-[color:rgba(255,182,72,0.12)] px-3 py-2">
              <p className="text-xs text-[var(--warning)]">Bulk update applied. Undo available for 15 seconds.</p>
              <button className="ops-btn ops-btn-secondary !py-1.5 text-xs" onClick={() => void undoBatchUpdate()}>
                Undo
              </button>
            </div>
          ) : null}

          <Table>
            <THead>
              <TR>
                <TH>Select</TH>
                <TH>Player</TH>
                <TH>Source</TH>
                <TH>Status</TH>
                <TH>Status Badge</TH>
                <TH>Checked In</TH>
                <TH>Booking Price</TH>
              </TR>
            </THead>
            <TBody>
              {rosterRows.map((row) => (
                <TR key={row.attendanceId}>
                  <TD>
                    <input
                      type="checkbox"
                      checked={selectedAttendanceIds.includes(row.attendanceId)}
                      onChange={() => toggleSelect(row.attendanceId)}
                    />
                  </TD>
                  <TD>
                    <p className="font-medium">{row.playerName}</p>
                    <p className="text-xs text-[var(--text-muted)]">{row.playerEmail}</p>
                  </TD>
                  <TD>
                    <Badge variant={row.source === 'walk_in' ? 'warning' : 'info'}>{row.source}</Badge>
                  </TD>
                  <TD>
                    <select
                      value={row.attendanceStatus}
                      onChange={(event) => void onStatusChange(row.attendanceId, event.target.value as AttendanceStatus)}
                      className="ops-control min-w-[130px]"
                    >
                      {attendanceStatuses.map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </TD>
                  <TD>
                    <Badge variant={statusVariant(row.attendanceStatus)}>{row.attendanceStatus}</Badge>
                  </TD>
                  <TD>{row.checkedInAt ? formatDateTime(row.checkedInAt) : '-'}</TD>
                  <TD className="kpi-value">{row.bookingPrice ? formatCurrency(row.bookingPrice) : '-'}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardBody>
      </Card>

      <Modal open={openWalkIn} onClose={() => setOpenWalkIn(false)} title="Add Walk-In">
        <form className="space-y-4" onSubmit={onAddWalkIn}>
          <div className="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">Select existing player</p>
            <input
              placeholder="Search player"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="ops-control"
            />
            <select value={selectedPlayerId} onChange={(event) => setSelectedPlayerId(event.target.value)} className="ops-control">
              <option value="">Quick-create instead</option>
              {filteredPlayers.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.firstName} {player.lastName} ({player.email})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">Quick-create walk-in</p>
            <div className="grid gap-2 md:grid-cols-2">
              <input placeholder="First name" value={firstName} onChange={(event) => setFirstName(event.target.value)} className="ops-control" />
              <input placeholder="Last name" value={lastName} onChange={(event) => setLastName(event.target.value)} className="ops-control" />
              <input placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} className="ops-control md:col-span-2" />
            </div>
          </div>

          <button type="submit" className="ops-btn ops-btn-primary">Add Walk-In</button>
        </form>
      </Modal>

      <Modal open={openConfirmAbsent} onClose={() => setOpenConfirmAbsent(false)} title="Confirm Mark All Absent">
        <p className="text-sm text-[var(--text-muted)]">
          This will set every roster attendee to absent for this event. Continue?
        </p>
        <div className="mt-4 flex gap-2">
          <button onClick={() => setOpenConfirmAbsent(false)} className="ops-btn ops-btn-secondary">Cancel</button>
          <button onClick={() => void onMarkAllAbsent()} className="ops-btn ops-btn-danger">Mark All Absent</button>
        </div>
      </Modal>
    </div>
  );
}

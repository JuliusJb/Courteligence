'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Badge, Card, CardBody, CardHeader, CardTitle, Table, TBody, TD, TH, THead, TR } from '@/components/ui';

interface Template {
  id: string;
  name: string;
  createdAt: string;
}

interface Run {
  id: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  format: string;
  summary?: string;
  createdAt: string;
  template?: { name: string };
}

const defaultTemplate = {
  name: 'Weekly Ops Pack',
  configJson: {
    widgets: ['kpis', 'benchmarks', 'goals', 'ai_insights'],
    includePortfolioCompare: true,
  },
};

const defaultSchedule = {
  templateId: '',
  recipients: 'ops@club.demo',
  frequency: 'weekly',
  nextRunAt: '',
  format: 'pdf',
};

function runVariant(status: Run['status']): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'completed') return 'success';
  if (status === 'running' || status === 'queued') return 'warning';
  if (status === 'failed') return 'danger';
  return 'neutral';
}

export default function ReportsClient({ clubId }: { clubId: string }) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [templateName, setTemplateName] = useState(defaultTemplate.name);
  const [schedule, setSchedule] = useState(defaultSchedule);

  const refresh = useCallback(async () => {
    const [templatesRes, runsRes] = await Promise.all([
      fetch(`/api/clubs/${clubId}/reports/templates`),
      fetch(`/api/clubs/${clubId}/reports/runs`),
    ]);

    const templatesJson = (await templatesRes.json()) as Template[];
    setTemplates(templatesJson);
    setRuns((await runsRes.json()) as Run[]);

    if (!schedule.templateId && templatesJson[0]) {
      setSchedule((prev) => ({ ...prev, templateId: templatesJson[0].id }));
    }
  }, [clubId, schedule.templateId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createTemplate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    await fetch(`/api/clubs/${clubId}/reports/templates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...defaultTemplate,
        name: templateName,
      }),
    });

    setTemplateName(defaultTemplate.name);
    await refresh();
  };

  const createSchedule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    await fetch(`/api/clubs/${clubId}/reports/schedules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        templateId: schedule.templateId,
        recipients: schedule.recipients
          .split(',')
          .map((value) => value.trim())
          .filter(Boolean),
        frequency: schedule.frequency,
        nextRunAt: new Date(schedule.nextRunAt || new Date()).toISOString(),
        format: schedule.format,
      }),
    });

    setSchedule(defaultSchedule);
    await refresh();
  };

  return (
    <div className="space-y-4 animate-[fadeIn_220ms_ease-out]">
      <div className="grid gap-4 xl:grid-cols-2">
        <Card variant="elevated">
          <CardHeader>
            <CardTitle>Report Templates</CardTitle>
          </CardHeader>
          <CardBody>
            <form className="flex gap-2" onSubmit={createTemplate}>
              <input className="ops-control" value={templateName} onChange={(event) => setTemplateName(event.target.value)} />
              <button className="ops-btn ops-btn-primary" type="submit">Create</button>
            </form>

            <Table className="mt-3">
              <THead>
                <TR>
                  <TH>Name</TH>
                  <TH>Created</TH>
                </TR>
              </THead>
              <TBody>
                {templates.map((template) => (
                  <TR key={template.id}>
                    <TD>{template.name}</TD>
                    <TD>{new Date(template.createdAt).toLocaleString()}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardBody>
        </Card>

        <Card variant="elevated">
          <CardHeader>
            <CardTitle>Schedule Report</CardTitle>
          </CardHeader>
          <CardBody>
            <form className="grid gap-2" onSubmit={createSchedule}>
              <select
                className="ops-control"
                value={schedule.templateId}
                onChange={(event) => setSchedule((prev) => ({ ...prev, templateId: event.target.value }))}
              >
                <option value="">Select template</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>{template.name}</option>
                ))}
              </select>
              <input
                className="ops-control"
                value={schedule.recipients}
                onChange={(event) => setSchedule((prev) => ({ ...prev, recipients: event.target.value }))}
                placeholder="comma-separated emails"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  className="ops-control"
                  value={schedule.frequency}
                  onChange={(event) => setSchedule((prev) => ({ ...prev, frequency: event.target.value }))}
                >
                  <option value="weekly">weekly</option>
                  <option value="monthly">monthly</option>
                </select>
                <input
                  className="ops-control"
                  type="datetime-local"
                  value={schedule.nextRunAt}
                  onChange={(event) => setSchedule((prev) => ({ ...prev, nextRunAt: event.target.value }))}
                />
                <select
                  className="ops-control"
                  value={schedule.format}
                  onChange={(event) => setSchedule((prev) => ({ ...prev, format: event.target.value }))}
                >
                  <option value="pdf">pdf</option>
                  <option value="csv">csv</option>
                  <option value="json">json</option>
                </select>
              </div>
              <button className="ops-btn ops-btn-primary" type="submit">Schedule</button>
            </form>
          </CardBody>
        </Card>
      </div>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle>Delivery Log</CardTitle>
        </CardHeader>
        <CardBody>
          <Table>
            <THead>
              <TR>
                <TH>Status</TH>
                <TH>Format</TH>
                <TH>Template</TH>
                <TH>Summary</TH>
                <TH>Created</TH>
              </TR>
            </THead>
            <TBody>
              {runs.map((run) => (
                <TR key={run.id}>
                  <TD><Badge variant={runVariant(run.status)}>{run.status}</Badge></TD>
                  <TD>{run.format}</TD>
                  <TD>{run.template?.name ?? '-'}</TD>
                  <TD>{run.summary ?? '-'}</TD>
                  <TD>{new Date(run.createdAt).toLocaleString()}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}

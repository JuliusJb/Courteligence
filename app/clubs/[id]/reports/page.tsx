import ReportsClient from './ReportsClient';

export default async function ReportsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ReportsClient clubId={id} />;
}

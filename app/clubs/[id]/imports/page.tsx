import ImportsClient from './ImportsClient';

export default async function ImportsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ImportsClient clubId={id} />;
}

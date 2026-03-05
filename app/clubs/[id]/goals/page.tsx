import GoalsClient from './GoalsClient';

export default async function GoalsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GoalsClient clubId={id} />;
}

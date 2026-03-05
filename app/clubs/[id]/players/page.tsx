import PlayersClient from './PlayersClient';

export default async function PlayersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PlayersClient clubId={id} />;
}

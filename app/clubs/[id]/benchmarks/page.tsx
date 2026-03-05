import BenchmarksClient from './BenchmarksClient';

export default async function BenchmarksPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BenchmarksClient clubId={id} />;
}

import ProgramsClient from './ProgramsClient';

export default async function ProgramsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProgramsClient clubId={id} />;
}

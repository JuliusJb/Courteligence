import ModelsClient from './ModelsClient';

export default async function ModelsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ModelsClient clubId={id} />;
}

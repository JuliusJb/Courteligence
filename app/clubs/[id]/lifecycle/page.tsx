import LifecycleClient from './LifecycleClient';

export default async function LifecyclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LifecycleClient clubId={id} />;
}

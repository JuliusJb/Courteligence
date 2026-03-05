import AIClient from './AIClient';

export default async function AIPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AIClient clubId={id} />;
}

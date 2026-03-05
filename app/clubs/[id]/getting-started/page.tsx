import { GettingStartedClient } from './GettingStartedClient';

export default async function GettingStartedPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: clubId } = await params;
  return <GettingStartedClient clubId={clubId} />;
}

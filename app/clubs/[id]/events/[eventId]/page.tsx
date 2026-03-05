import EventDetailClient from './EventDetailClient';

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string; eventId: string }>;
}) {
  const { id, eventId } = await params;
  return <EventDetailClient clubId={id} eventId={eventId} />;
}

import EventsClient from './EventsClient';

export default async function EventsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EventsClient clubId={id} />;
}

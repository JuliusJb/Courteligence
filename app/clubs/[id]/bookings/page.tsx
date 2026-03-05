import BookingsClient from './BookingsClient';

export default async function BookingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BookingsClient clubId={id} />;
}

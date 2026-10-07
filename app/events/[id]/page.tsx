import EventDetailsExperience from "@/components/EventDetailsExperience";

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EventDetailsExperience slug={id} />;
}

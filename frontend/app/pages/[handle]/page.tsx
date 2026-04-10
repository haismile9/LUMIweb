import { redirect } from 'next/navigation';

export default async function LegacyCmsPageRedirect({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  redirect(`/${handle}`);
}

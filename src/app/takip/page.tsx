import { Tracking } from "@/components/tracking";
export const metadata = { title: "Sipariş takibi" };
export default async function Page({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  return <Tracking initialCode={code || ""} />;
}

import { Admin } from "@/components/admin";
export const metadata = { title: "İşletme paneli" };
export default function Page() {
  return <Admin demo={process.env.NODE_ENV !== "production" && !process.env.ADMIN_PASSWORD} />;
}

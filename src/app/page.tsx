import { BillDashboard } from "@/components/BillDashboard";
import { isSupabaseConfigured } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const cloudEnabled = isSupabaseConfigured();
  return <BillDashboard cloudEnabled={cloudEnabled} />;
}

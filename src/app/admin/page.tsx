
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Visitor = {
  session_id: string;
  first_seen_at: string | null;
  last_seen_at: string | null;
  device_type: string | null;
  browser: string | null;
  country: string | null;
  city: string | null;
};

type Usage = {
  id: number;
  tool_name: string | null;
  action: string | null;
  created_at: string | null;
};

export default function AdminDashboard() {
  const supabase = createClient();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState({
    visitors: 0,
    pageViews: 0,
    toolUses: 0,
  });
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [usage, setUsage] = useState<Usage[]>([]);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError || !authData.user) {
          router.replace("/admin/login");
          return;
        }

        const { data: admin, error: adminError } = await supabase
          .from("admin_users")
          .select("user_id")
          .eq("user_id", authData.user.id)
          .maybeSingle();

        if (adminError || !admin) {
          await supabase.auth.signOut();
          router.replace("/admin/login");
          return;
        }

        const [
          visitorCount,
          pageViewCount,
          toolCount,
          visitorList,
          usageList,
        ] = await Promise.all([
          supabase.from("visitor_sessions").select("*", {
            count: "exact",
            head: true,
          }),
          supabase.from("page_views").select("*", {
            count: "exact",
            head: true,
          }),
          supabase.from("tool_usage").select("*", {
            count: "exact",
            head: true,
          }),
          supabase
            .from("visitor_sessions")
            .select(
              "session_id, first_seen_at, last_seen_at, device_type, browser, country, city"
            )
            .order("last_seen_at", { ascending: false })
            .limit(10),
          supabase
            .from("tool_usage")
            .select("id, tool_name, action, created_at")
            .order("created_at", { ascending: false })
            .limit(10),
        ]);

        if (
          visitorCount.error ||
          pageViewCount.error ||
          toolCount.error ||
          visitorList.error ||
          usageList.error
        ) {
          throw new Error(
            visitorCount.error?.message ||
              pageViewCount.error?.message ||
              toolCount.error?.message ||
              visitorList.error?.message ||
              usageList.error?.message ||
              "Dashboard data load nahi hua."
          );
        }

        if (!active) return;

        setStats({
          visitors: visitorCount.count ?? 0,
          pageViews: pageViewCount.count ?? 0,
          toolUses: toolCount.count ?? 0,
        });

        setVisitors(visitorList.data ?? []);
        setUsage(usageList.data ?? []);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Dashboard load nahi hua."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [router, supabase]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-lg font-semibold text-blue-700">
          Loading Admin Dashboard...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-slate-900">
              ❤️ I LOVE IMAGES
            </h1>
            <p className="mt-1 text-slate-500">
              Admin Control Dashboard
            </p>
          </div>

          <button
            onClick={logout}
            className="rounded-xl bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700"
          >
            Logout
          </button>
        </header>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            <strong>Dashboard Error:</strong> {error}
          </div>
        )}

        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard title="Total Visitors" value={stats.visitors} />
          <StatCard title="Total Page Views" value={stats.pageViews} />
          <StatCard title="Total Tool Uses" value={stats.toolUses} />
        </section>

        <section className="mt-8 rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-xl font-bold text-slate-900">
            Recent Visitors
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-slate-500">
                  <th className="p-3">Device</th>
                  <th className="p-3">Browser</th>
                  <th className="p-3">Location</th>
                  <th className="p-3">Last Seen</th>
                </tr>
              </thead>
              <tbody>
                {visitors.map((visitor) => (
                  <tr
                    key={visitor.session_id}
                    className="border-b last:border-0"
                  >
                    <td className="p-3">{visitor.device_type || "Unknown"}</td>
                    <td className="p-3">{visitor.browser || "Unknown"}</td>
                    <td className="p-3">
                      {[visitor.city, visitor.country]
                        .filter(Boolean)
                        .join(", ") || "Unknown"}
                    </td>
                    <td className="p-3">
                      {visitor.last_seen_at
                        ? new Date(visitor.last_seen_at).toLocaleString()
                        : "Unknown"}
                    </td>
                  </tr>
                ))}
                {visitors.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-4 text-center text-slate-500">
                      Abhi visitor data nahi hai.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-8 rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-xl font-bold text-slate-900">
            Recent Tool Activity
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-slate-500">
                  <th className="p-3">Tool</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {usage.map((item) => (
                  <tr key={item.id} className="border-b last:border-0">
                    <td className="p-3">{item.tool_name || "Unknown"}</td>
                    <td className="p-3">{item.action || "Unknown"}</td>
                    <td className="p-3">
                      {item.created_at
                        ? new Date(item.created_at).toLocaleString()
                        : "Unknown"}
                    </td>
                  </tr>
                ))}
                {usage.length === 0 && (
                  <tr>
                    <td colSpan={3} className="p-4 text-center text-slate-500">
                      Abhi tool activity nahi hai.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <p className="mt-8 text-center text-sm text-slate-400">
          I LOVE IMAGES Admin Panel
        </p>
      </div>
    </main>
  );
}

function StatCard({
  title,
  value,
}: {
  title: string;
  value: number;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-sm font-semibold text-slate-500">{title}</p>
      <p className="mt-3 text-4xl font-black text-blue-700">{value}</p>
    </div>
  );
}

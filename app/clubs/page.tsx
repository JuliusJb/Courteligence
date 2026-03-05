import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createClient as adminClient } from '@supabase/supabase-js';

export default async function ClubsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const db = adminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  const { data: userRecord } = await db
    .from('User')
    .select('clubId, role')
    .eq('supabaseId', user.id)
    .maybeSingle();

  // Regular club managers → go straight to their club
  if (userRecord?.clubId && userRecord.role !== 'admin') {
    redirect(`/clubs/${userRecord.clubId}/dashboard`);
  }

  // Admin → show all clubs
  const { data: clubs } = await db
    .from('Club')
    .select('id, name, city, country, totalCourts, subscriptionStatus')
    .order('name');

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6 animate-[fadeIn_220ms_ease-out]">
      <div>
        <h1 className="text-2xl font-bold text-white">All Clubs</h1>
        <p className="text-slate-400 text-sm mt-1">Admin view — {clubs?.length ?? 0} clubs registered</p>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-700">
            <tr>
              {['Club', 'Location', 'Courts', 'Status', ''].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {(clubs ?? []).map((club) => (
              <tr key={club.id} className="hover:bg-slate-700/30 transition-colors">
                <td className="px-4 py-3 font-medium text-white">{club.name}</td>
                <td className="px-4 py-3 text-slate-400">{club.city}, {club.country}</td>
                <td className="px-4 py-3 text-slate-300">{club.totalCourts}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                    club.subscriptionStatus === 'trial'
                      ? 'bg-blue-500/20 text-blue-300'
                      : club.subscriptionStatus === 'active'
                      ? 'bg-green-500/20 text-green-300'
                      : 'bg-red-500/20 text-red-300'
                  }`}>
                    {club.subscriptionStatus}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <a href={`/clubs/${club.id}/dashboard`} className="text-blue-400 hover:text-blue-300 text-xs font-medium transition-colors">
                    Open →
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

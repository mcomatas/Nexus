import { apiFetch } from "@/lib/games";
import { GameCard } from "@/components/gamecard";
import { GameLog } from "@/lib/types";
import { notFound } from "next/navigation";
import Link from "next/link";

type UserPageProps = {
  params: Promise<{ username: string }>;
}

export default async function UserPage({ params }: UserPageProps) {
  const { username } = await params;
  const userPath = `users/username/${username}`;
  let user;
  try {
    user = await apiFetch(userPath);
  } catch (err) {
    if (err instanceof Error && err.message === "404") notFound();
    throw err;
  }
  const logsPath = `game-logs?user_id=${user.id}`;
  const logs: GameLog[] = await apiFetch(logsPath);

  const reviewCount = logs.filter((log) => log.review_text).length;
  const rated = logs.filter((log) => log.rating !== null);
  const avgRating = rated.length > 0
    ? (rated.reduce((sum, log) => sum + Number(log.rating), 0) / rated.length).toFixed(1)
    : "-";
  const joined = new Date(user.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold">{user.username}</h1>
      <p className="text-sm text-text-primary/60">Joined {joined}</p>

      <div className="flex flex-row gap-x-8 mt-4 mb-6">
        <p><span className="font-semibold">{logs.length}</span> played</p>
        <p><span className="font-semibold">{reviewCount}</span> reviewed</p>
        <p><span className="font-semibold">{avgRating}</span> avg rating</p>
      </div>

      {logs.length === 0 ? (
        <p className="border-t border-text-muted py-6 text-text-primary/60">No games logged yet.</p>
      ) : (
        logs.map((log) => (
          <div key={log.igdb_id} className="flex flex-row gap-x-6 py-6 border-t border-text-muted">
            <div className="w-32 shrink-0">
              <GameCard game={log} rating={log.rating} />
            </div>
            <div className="flex flex-col gap-y-2 min-w-0">
              <Link href={`/games/${log.slug}`} className="w-fit text-lg font-semibold hover:underline">
                {log.title}
              </Link>
              {log.review_text && (
                <p className="text-text-primary/80 whitespace-pre-line wrap-break-word">{log.review_text}</p>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  )
}

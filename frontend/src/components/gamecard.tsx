import Link from "next/link";
import Image from "next/image";
import { Game } from "@/lib/types";

export const GameCard = ({ game, rating }: { game: Game; rating?: string | null }) => {
  return (
    <Link
      href={`/games/${game.slug}`}
      className="relative block w-fit"
    >
      {rating &&
        <span className="absolute top-2 right-2 bg-primary rounded-full px-2 py-0.5 text-sm font-semibold">
          {Number(rating)}
        </span>
      }
      <Image
        className="rounded-lg border-black border-solid border-2 aspect-9/12 hover:border-text-primary/70 hover:border-4 transition-all"
        src={game.cover_url}
        alt={game.title}
        height={300}
        width={240}
        quality={100}
      />
    </Link>
  );
};

import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { BookOpen } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { PaginatedMonsterGrid } from "@/components/monster/PaginatedMonsterGrid";
import { Button } from "@/components/ui/button";
import { listOfficialConditions } from "@/lib/db/condition";
import { officialConditionsQueryOptions } from "@/lib/hooks/useConditions";
import { getQueryClient } from "@/lib/queryClient";
import { monstersService } from "@/lib/services/monsters";
import {
  MonsterRoleOptions,
  MonsterTypeOptions,
  PaginateMonstersSortOptions,
} from "@/lib/services/monsters/types";
import { getMonsterUrl } from "@/lib/utils/url";
import { publicMonstersInfiniteQueryOptions } from "./hooks";

const searchParamsSchema = z.object({
  id: z.string().optional(),
  sort: z.enum(PaginateMonstersSortOptions).default("-createdAt"),
  type: z.enum(MonsterTypeOptions).default("all"),
  search: z.string().optional(),
  source: z.string().optional(),
  role: z.enum(MonsterRoleOptions).optional(),
  level: z.coerce.number().int().optional(),
});

type SearchParams = z.infer<typeof searchParamsSchema>;

export default async function MonstersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const rawParams = await searchParams;
  const parseResult = searchParamsSchema.safeParse(rawParams);
  if (!parseResult.success) {
    redirect("/monsters");
  }
  const params = parseResult.data;

  if (params.id) {
    const m = await monstersService.getPublicMonster(params.id);
    if (!m) redirect("/monsters");
    if (m) redirect(getMonsterUrl(m));
  }

  const queryClient = getQueryClient();
  await Promise.all([
    queryClient.prefetchQuery({
      ...officialConditionsQueryOptions(),
      queryFn: listOfficialConditions,
    }),
    queryClient.prefetchInfiniteQuery({
      ...publicMonstersInfiniteQueryOptions(params),
      queryFn: () =>
        monstersService.paginatePublicMonsters({
          ...params,
          type: params.type === "hazard" ? "all" : params.type,
          limit: 12,
        }),
    }),
  ]);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Monsters</h1>
        <Button asChild variant="link">
          <Link href="/monsters/official">
            <BookOpen />
            Official Monster Index
          </Link>
        </Button>
      </header>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <PaginatedMonsterGrid kind="monsters" />
      </HydrationBoundary>
    </div>
  );
}

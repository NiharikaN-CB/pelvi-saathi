import { useId, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronRight, Search, UserRound } from "lucide-react";
import { LineArtFace } from "@/components/art/LineArtFace";
import { ChoicePills } from "@/components/visit/Choices";
import { PLAN_CONFIG } from "@/content/tables";
import { db, type ParticipantRecord, type ParticipantStatus } from "@/db";
import { useT } from "@/i18n";
import { todayLocal } from "@/lib/dates";
import { formatLocalDate } from "@/lib/formatDate";
import { cn } from "@/lib/utils";
import { currentWeek } from "@/logic/plan";

type Filter = "all" | "active" | "completed" | "referred";

const CHIP_STYLE: Record<ParticipantStatus, string> = {
  active: "border-forest bg-leaf text-leaf-ink",
  completed: "border-teal bg-cream text-teal",
  referred: "border-rust bg-card text-ink",
  stopped: "border-muted-foreground bg-muted text-ink",
};

export function StatusChip({ status }: { status: ParticipantStatus }) {
  const { t } = useT();
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border-2 px-2.5 py-0.5 text-caption font-bold",
        CHIP_STYLE[status],
      )}
    >
      {t(`content.plan.status.${status}`)}
    </span>
  );
}

/**
 * Searchable list of local participant codes with status chips and
 * All / Active / Completed / Referred filters (SPEC §6.11). The search box is
 * only used to find a code; nothing typed here is stored.
 */
export function ParticipantPicker({
  onSelect,
}: {
  onSelect: (participant: ParticipantRecord) => void;
}) {
  const { t, lng } = useT();
  const searchId = useId();
  const filterId = useId();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const participants = useLiveQuery(
    () => db().participants.orderBy("createdAt").reverse().toArray(),
    [],
  );
  const today = todayLocal();

  const normalised = query
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .replace(/^PS/, "");
  const shown = useMemo(
    () =>
      (participants ?? []).filter(
        (p) =>
          (filter === "all" || p.status === filter) &&
          (normalised === "" || p.code.replace("PS-", "").includes(normalised)),
      ),
    [participants, filter, normalised],
  );

  if (participants === undefined) return null;

  if (participants.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-teal bg-card p-6 text-center">
        <LineArtFace className="h-28 w-24" />
        <p className="max-w-[48ch] text-body">{t("participants.empty")}</p>
      </div>
    );
  }

  return (
    <section aria-labelledby="choose-participant">
      <h2 id="choose-participant" className="text-h3 text-rose">
        {t("participants.chooseTitle")}
      </h2>
      <div className="mt-3">
        <label htmlFor={searchId} className="block text-body font-bold">
          {t("participants.search")}
        </label>
        <div className="relative mt-1">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-teal"
            aria-hidden="true"
          />
          <input
            id={searchId}
            type="search"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={8}
            value={query}
            onChange={(e) => setQuery(e.target.value.toUpperCase().replace(/[^A-Z0-9 -]/g, ""))}
            aria-describedby={`${searchId}-help`}
            className="min-h-12 w-full rounded-button border-2 border-teal bg-card ps-10 pe-3 text-lead tracking-wider"
            lang="en"
          />
        </div>
        <p id={`${searchId}-help`} className="mt-1 text-small text-muted-foreground">
          {t("participants.searchHelp")}
        </p>
      </div>

      <div className="mt-3">
        <p id={filterId} className="text-small font-bold">
          {t("participants.filterLabel")}
        </p>
        <ChoicePills
          className="mt-1 [&>button]:min-h-12 [&>button]:min-w-0 [&>button]:px-4 [&>button]:text-body"
          value={filter}
          onChange={setFilter}
          labelledBy={filterId}
          options={[
            { value: "all", label: t("participants.all") },
            { value: "active", label: t("content.plan.status.active") },
            { value: "completed", label: t("content.plan.status.completed") },
            { value: "referred", label: t("content.plan.status.referred") },
          ]}
        />
      </div>

      {shown.length === 0 ? (
        <p className="mt-4 rounded-card bg-blush p-3 text-body text-teal">
          {t("participants.noMatch")}
        </p>
      ) : (
        <ul className="mt-4 grid gap-2" aria-label={t("participants.chooseTitle")}>
          {shown.map((p) => (
            <li key={p.code}>
              <button
                type="button"
                onClick={() => onSelect(p)}
                className="press flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-card border-2 border-hairline bg-card px-4 py-2 text-start hover:border-teal"
              >
                <UserRound
                  className="size-6 shrink-0 text-forest"
                  aria-hidden="true"
                  strokeWidth={1.75}
                />
                <span className="flex-1">
                  <span lang="en" className="block text-lead font-bold tracking-wider">
                    {p.code}
                  </span>
                  <span className="block text-small text-muted-foreground">
                    {t("participants.startedOn", { date: formatLocalDate(p.planStartDate, lng) })} ·{" "}
                    {t("participants.weekOf", {
                      week: currentWeek(p.planStartDate, today, PLAN_CONFIG),
                      total: PLAN_CONFIG.durationWeeks,
                    })}
                  </span>
                </span>
                <StatusChip status={p.status} />
                <ChevronRight className="size-5 shrink-0 text-teal" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

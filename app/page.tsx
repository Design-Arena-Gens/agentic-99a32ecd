type ApiEvent = {
  idEvent: string;
  strLeague: string | null;
  dateEvent: string | null; // YYYY-MM-DD
  strTime: string | null; // HH:mm:ss
  strTimeLocal: string | null; // HH:mm:ss
  strEvent: string | null; // Home Team vs Away Team
  strHomeTeam: string | null;
  strAwayTeam: string | null;
};

async function fetchTodayMatches(): Promise<ApiEvent[]> {
  const today = new Date();
  const yyyy = today.getUTCFullYear();
  const mm = String(today.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(today.getUTCDate()).padStart(2, '0');
  const dateParam = `${yyyy}-${mm}-${dd}`;

  const url = `https://www.thesportsdb.com/api/v1/json/3/eventsday.php?d=${dateParam}&s=Soccer`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) return [];
  const data = await res.json();
  const events = Array.isArray(data?.events) ? data.events : [];
  return events as ApiEvent[];
}

function formatHumanDateRu(date: Date): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric', month: 'long', year: 'numeric'
  }).format(date);
}

function toLocalTimeString(dateStr: string | null, timeStr: string | null): string {
  if (!dateStr || !timeStr) return '?';
  try {
    // Compose ISO in UTC to avoid timezone ambiguities from API
    const iso = `${dateStr}T${timeStr.replace(/\.(\d{3})?Z?$/, '')}Z`;
    const d = new Date(iso);
    return new Intl.DateTimeFormat('ru-RU', {
      hour: '2-digit', minute: '2-digit'
    }).format(d);
  } catch {
    return timeStr.slice(0,5);
  }
}

export default async function Page() {
  const [events, now] = await Promise.all([
    fetchTodayMatches(),
    Promise.resolve(new Date())
  ]);

  const leagues = new Map<string, ApiEvent[]>();
  for (const ev of events) {
    const league = ev.strLeague ?? '?????? ???????';
    if (!leagues.has(league)) leagues.set(league, []);
    leagues.get(league)!.push(ev);
  }

  // Sort leagues by number of matches desc
  const leagueList = [...leagues.entries()].sort((a, b) => b[1].length - a[1].length);

  const totalMatches = events.length;
  const totalLeagues = leagueList.length;

  return (
    <main className="container">
      <header className="header">
        <h1 style={{margin:0}}>??????????? ?????????? ?????</h1>
        <span className="badge">{formatHumanDateRu(now)}</span>
      </header>

      <section className="card" style={{marginTop:16}}>
        <p style={{marginTop:0,lineHeight:1.6}}>
          ??????? {formatHumanDateRu(now).toLowerCase()} ? ???? ??????? ????????????? {totalMatches} ????{ending(totalMatches)} ? {totalLeagues} ???????{endingTournament(totalLeagues)}. 
          ???? ? ??????? ????? ?? ????? ? ???????? ?????? ??????. ?????? ??????????? ????????????? ? ??????? ???.
        </p>
      </section>

      {leagueList.length === 0 && (
        <section className="card" style={{marginTop:16}}>
          <p style={{margin:0}}>?? ??????? ? ???????? ????????? ??? ??????????. ????????? ????? ? ?? ??????? ?????? ?????????????.</p>
        </section>
      )}

      {leagueList.map(([league, evs]) => {
        const sorted = [...evs].sort((a, b) => {
          const at = (a.strTimeLocal ?? a.strTime ?? '').slice(0,5);
          const bt = (b.strTimeLocal ?? b.strTime ?? '').slice(0,5);
          return at.localeCompare(bt);
        });
        return (
          <section key={league} className="league card">
            <h3>{league}</h3>
            <div>
              {sorted.map((m) => {
                const time = toLocalTimeString(m.dateEvent, m.strTimeLocal ?? m.strTime);
                const home = m.strHomeTeam ?? '?';
                const away = m.strAwayTeam ?? '?';
                return (
                  <div key={m.idEvent} className="match">
                    <div className="teams">
                      <strong>{home}</strong>
                      <span style={{color:'#4b5563'}}>vs</span>
                      <strong>{away}</strong>
                    </div>
                    <div className="kickoff">{time}</div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      <footer className="footer">
        ???????? ??????: TheSportsDB (????????? API). ????? ??????? ????????????.
      </footer>
    </main>
  );
}

function ending(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return '?';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return '?';
  return '??';
}

function endingTournament(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return '?';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return '??';
  return '??';
}

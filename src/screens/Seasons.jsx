// Más › Temporadas anteriores de la porra: campeón, clasificación final y quién ganó cada GP.
import { useEffect, useMemo, useState } from 'react';
import { buildIndex, championOf } from '../data.js';
import { call } from '../store.js';
import { ChampionCard, Icon, Offline, TopBar, useData } from '../ui.jsx';

function useLoad(fn, deps) {
  const [state, setState] = useState({ status: 'loading', data: null });
  useEffect(() => {
    let alive = true;
    setState({ status: 'loading', data: null });
    fn()
      .then((data) => alive && setState({ status: 'ready', data }))
      .catch(() => alive && setState({ status: 'error', data: null }));
    return () => {
      alive = false;
    };
  }, deps);
  return state;
}

function Wait({ state }) {
  return state.status === 'loading' ? (
    <p className="muted" style={{ padding: 20 }}>
      Cargando…
    </p>
  ) : (
    <p className="err-text" style={{ padding: 20 }}>
      No se ha podido cargar. Comprueba la conexión.
    </p>
  );
}

export function Seasons() {
  const state = useLoad(() => call('past_seasons'), []);
  const list = state.data || [];
  return (
    <>
      <TopBar title="Temporadas anteriores" back="mas" who={false} />
      <main className="main has-nav">
        <Offline />
        {state.status !== 'ready' ? (
          <Wait state={state} />
        ) : !list.length ? (
          <p className="muted" style={{ padding: 20 }}>
            Todavía no hay temporadas terminadas.
          </p>
        ) : (
          <div className="menu">
            {list.map((s) => {
              const [a, b] = s.standings;
              return (
                <a key={s.season} className="mitem" href={`#/mas/temporadas/${s.season}`}>
                  <Icon name="trophy" size={24} stroke={1.9} />
                  <span className="txt">
                    <b>Porra {s.season}</b>
                    <small>
                      {a ? `Campeón: ${a.name} · ${a.total} puntos${b ? ` (+${a.total - b.total})` : ''}` : `${s.rounds} GP`}
                    </small>
                  </span>
                  <span className="muted">
                    <Icon name="next" />
                  </span>
                </a>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}

export function Season({ year }) {
  const { active } = useData();
  const state = useLoad(() => call('past_seasons', { p_season: Number(year) }), [year]);
  const data = state.data;
  const d = useMemo(() => (data ? buildIndex(data) : null), [data]);
  const standings = data ? data.standings : [];
  // Las temporadas sacadas de la hoja antigua no tienen victorias de pilotos: no se enseña la línea.
  const hasWins = standings.some((s) => s.race_wins > 0 || s.sprint_wins > 0);
  const champ = d ? championOf(d, standings, data.season) : null;
  const finished = d ? data.events.filter((e) => e.status === 'finished') : [];
  return (
    <>
      <TopBar title={`Porra ${year}`} back="mas/temporadas" who={false} />
      <main className="main has-nav">
        <Offline />
        {state.status !== 'ready' ? (
          <Wait state={state} />
        ) : (
          <>
            {champ ? <ChampionCard champ={champ} /> : null}
            <section className="sec">
              <div className="sec-head">
                <h2 className="h2">Clasificación final</h2>
                <div className="small muted">{finished.length} GP</div>
              </div>
              <div className="rows">
                {standings.map((s, i) => (
                  <div key={s.player_id} className={`lrow ${s.player_id === active ? 'mine' : ''}`}>
                    <div className={`pos ${i === 0 ? 'first' : ''}`}>{i + 1}</div>
                    <div className="name">
                      <span>
                        {s.name} {s.player_id === active ? <span className="tag you">Tú</span> : null}
                      </span>
                      {hasWins ? (
                        <small>
                          {s.race_wins} {s.race_wins === 1 ? 'carrera ganada' : 'carreras ganadas'} · {s.sprint_wins} {s.sprint_wins === 1 ? 'Sprint' : 'Sprints'}
                        </small>
                      ) : null}
                    </div>
                    <div className="pts">{s.total}</div>
                  </div>
                ))}
              </div>
            </section>
            <section className="sec">
              <div className="sec-head">
                <h2 className="h2">GP a GP</h2>
                <div className="small muted">Quién hizo más puntos</div>
              </div>
              <div className="rows">
                {data.events.map((e) => {
                  if (e.status === 'cancelled') {
                    return (
                      <div key={e.id} className="lrow">
                        <div className="pos">{e.round}</div>
                        <div className="name">
                          <span>{e.name}</span>
                          <small>Cancelado</small>
                        </div>
                        <div className="pts" />
                      </div>
                    );
                  }
                  if (e.status !== 'finished') return null;
                  const best = Math.max(0, ...standings.map((s) => d.scoreOf(s.player_id, e.id)?.total || 0));
                  const tops = standings.filter((s) => best > 0 && (d.scoreOf(s.player_id, e.id)?.total || 0) === best);
                  const rider = tops.length === 1 ? d.riders.get(d.voteOf(tops[0].player_id, e.id)?.rider_id)?.short_name : '';
                  return (
                    <div key={e.id} className="lrow">
                      <div className="pos">{e.round}</div>
                      <div className="name">
                        <span>{e.name}</span>
                        <small>{tops.length ? `${tops.map((s) => s.name).join(', ')}${rider ? ` · con ${rider}` : ''}` : 'Nadie puntuó'}</small>
                      </div>
                      <div className="pts">{best || ''}</div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </main>
    </>
  );
}

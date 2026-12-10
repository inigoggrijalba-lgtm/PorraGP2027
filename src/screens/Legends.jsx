// Más › Histórico MotoGP › Leyendas: los grandes de la historia con sus títulos, victorias y trayectoria.
import { useEffect, useState } from 'react';
import { call } from '../store.js';
import { Icon, Offline, Photo, TopBar } from '../ui.jsx';
import { country, lastSize, Line, moment, Tile } from './Riders.jsx';

const DARK = { team_color: '#1C1C1F', text_color: '#F5F4F2' };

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

const years = (l) => (l.start_year ? `${l.start_year}–${l.retired_year || ''}` : '');

export function Legends() {
  const state = useLoad(() => call('get_legends'), []);
  const list = state.data || [];
  return (
    <>
      <TopBar title="Leyendas" back="mas/historico" who={false} />
      <main className="main has-nav">
        <Offline />
        {state.status === 'loading' ? (
          <p className="muted" style={{ padding: 20 }}>
            Cargando las leyendas…
          </p>
        ) : state.status === 'error' ? (
          <p className="err-text" style={{ padding: 20 }}>
            No se han podido cargar las leyendas. Comprueba la conexión.
          </p>
        ) : (
          <>
            <p className="small muted" style={{ padding: '14px 20px 4px' }}>
              {list.length} pilotos, ordenados por títulos mundiales y victorias en todas las categorías.
            </p>
            <div className="rows" style={{ padding: '0 20px' }}>
              {list.map((l, i) => (
                <a key={l.id} className="lgd-row" href={`#/mas/leyendas/${l.id}`}>
                  <span className="lgd-pos">{i + 1}</span>
                  <Photo rider={{ ...DARK, photo_url: l.photo }} size="s" />
                  <span className="lgd-txt">
                    <b>
                      {l.name} {l.surname}
                    </b>
                    <small>
                      {[country(l.country), years(l)].filter(Boolean).join(' · ')}
                    </small>
                  </span>
                  <span className="lgd-num">
                    <b>{l.titles}</b>
                    <small>{l.titles === 1 ? 'título' : 'títulos'}</small>
                  </span>
                  <span className="lgd-num">
                    <b>{l.wins}</b>
                    <small>{l.wins === 1 ? 'victoria' : 'victorias'}</small>
                  </span>
                </a>
              ))}
            </div>
            <p className="small muted" style={{ padding: '14px 20px 0' }}>
              Datos oficiales de MotoGP.
            </p>
          </>
        )}
      </main>
    </>
  );
}

export function Legend({ id }) {
  const state = useLoad(() => call('get_legends', { p_id: Number(id) }), [id]);
  const l = state.data;
  const st = l && l.stats;
  const [more, setMore] = useState(false);
  return (
    <>
      <TopBar title="Leyenda" back="mas/leyendas" who={false} />
      <main className="main has-nav">
        <Offline />
        {state.status === 'loading' ? (
          <p className="muted" style={{ padding: 20 }}>
            Cargando la ficha…
          </p>
        ) : state.status === 'error' || !l ? (
          <p className="err-text" style={{ padding: 20 }}>
            No se ha podido cargar la ficha. Comprueba la conexión.
          </p>
        ) : (
          <>
            <section className="rhero">
              <div className="rhero-info">
                <div className="rhero-num">{l.number ?? ''}</div>
                <div>
                  <div className="rhero-first">
                    {l.name}
                    {l.nickname ? ` «${l.nickname}»` : ''}
                  </div>
                  <h1 className="rhero-last" style={{ '--fs': `${lastSize(l.surname)}px` }}>
                    {l.surname}
                  </h1>
                  <div className="small muted" style={{ marginTop: 8 }}>
                    {[country(l.country), years(l)].filter(Boolean).join(' · ')}
                  </div>
                </div>
              </div>
              <Photo rider={{ ...DARK, photo_url: l.photo }} size="xl" />
            </section>
            {st ? (
              <div className="ktiles">
                <Tile label="Títulos mundiales" value={st.titles} />
                <Tile label="Victorias" value={st.wins} />
                <Tile label="Podios" value={st.podiums} />
                <Tile label="Poles" value={st.poles} />
              </div>
            ) : null}
            <section className="sec">
              <h2 className="h2" style={{ marginBottom: 12 }}>
                Trayectoria
              </h2>
              <div className="rows">
                {st ? (
                  <>
                    <Line label="Carreras disputadas">{st.races ? st.races.total : null}</Line>
                    <Line label="Vueltas rápidas en carrera">{st.fastest_laps ? st.fastest_laps.total : null}</Line>
                    <Line label="Primer Gran Premio">{moment(st.first_gp)}</Line>
                    <Line label="Primera victoria">{moment(st.first_win)}</Line>
                    {st.first_win_motogp && st.first_win && st.first_win.cat !== st.first_win_motogp.cat ? <Line label="Primera en la categoría reina">{moment(st.first_win_motogp, false)}</Line> : null}
                    <Line label="Última victoria">{moment(st.last_win)}</Line>
                  </>
                ) : null}
                <Line label="Años en el Mundial">{years(l)}</Line>
                <Line label="Nacimiento">
                  {l.birth_date ? new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${l.birth_date}T12:00:00Z`)).replace('.', '') : null}
                </Line>
                <Line label="Lugar">{l.birth_city}</Line>
              </div>
            </section>
            {l.bio ? (
              <section className="sec">
                <h2 className="h2" style={{ marginBottom: 12 }}>
                  Historia
                </h2>
                <p className={`lgd-bio ${more ? 'open' : ''}`}>{l.bio}</p>
                {l.bio.length > 600 ? (
                  <button className="btn faint lit" style={{ marginTop: 10 }} onClick={() => setMore((v) => !v)}>
                    {more ? 'Ver menos' : 'Leer entera'}
                  </button>
                ) : null}
              </section>
            ) : null}
          </>
        )}
      </main>
    </>
  );
}

// Acceso desde el Histórico MotoGP.
export function LegendsLink() {
  return (
    <div className="menu" style={{ marginTop: 6 }}>
    <a className="mitem" href="#/mas/leyendas">
      <Icon name="trophy" size={24} stroke={1.9} />
      <span className="txt">
        <b>Leyendas</b>
        <small>Agostini, Nieto, Rossi, Márquez, Doohan… sus títulos y victorias</small>
      </span>
      <span className="muted">
        <Icon name="next" />
      </span>
    </a>
    </div>
  );
}


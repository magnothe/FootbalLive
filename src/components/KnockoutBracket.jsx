import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Crest from './Crest.jsx';
import { ChevronIcon, TrophyIcon } from './Icons.jsx';
import { useHorizontalRail } from './useHorizontalRail.js';
import './KnockoutBracket.css';

function shortDate(date) {
    if (!date) return '';
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
}

function TieTeamRow({ team, leg1, leg2, total, pens, twoLegged, won, lost }) {
    const cls = [
        'bk-team',
        team.tbd ? 'is-tbd'  : '',
        won      ? 'is-won'  : '',
        lost     ? 'is-lost' : '',
    ].filter(Boolean).join(' ');

    return (
        <div className={cls}>
            {team.seed && <span className="bk-seed">{team.seed}</span>}
            <Crest className="bk-crest" src={team.crest} size={20} />
            <span className="bk-name" title={team.full || team.name}>{team.name}</span>

            <span className="bk-scores num">
                {twoLegged && (
                    <>
                        <span className="bk-leg" title="Jogo de ida">{leg1 != null ? leg1 : '–'}</span>
                        <span className="bk-leg" title="Jogo de volta">{leg2 != null ? leg2 : '–'}</span>
                    </>
                )}
                <span className="bk-tot" title={twoLegged ? 'Placar agregado' : 'Placar'}>
                    {total != null ? total : '—'}
                </span>
                {pens != null && <span className="bk-pens" title="Pênaltis">({pens})</span>}
            </span>
        </div>
    );
}

function TieCard({ tie, leagueKey, isFinal }) {
    const wonA  = tie.winner === 'A';
    const wonB  = tie.winner === 'B';
    const lostA = tie.winner === 'B';
    const lostB = tie.winner === 'A';

    const primaryGame = tie.legs.length ? tie.legs[tie.legs.length - 1].game : null;
    const primaryHref = primaryGame ? `/${leagueKey}/partida/${primaryGame.id}/lances` : null;

    const datesLabel = tie.legs
        .map(l => shortDate(l.game.date))
        .filter(Boolean)
        .join(' · ');

    const body = (
        <>
            <div className="bk-card-head">
                <span className="bk-card-meta">
                    {tie.live ? (
                        <span className="state live"><i />ao vivo</span>
                    ) : isFinal ? (
                        <span className="bk-final-tag"><TrophyIcon /> Decisão</span>
                    ) : (
                        <span>{datesLabel || (tie.twoLegged ? 'Ida e volta' : 'Jogo único')}</span>
                    )}
                </span>
                {tie.twoLegged && !tie.placeholder && (
                    <span className="bk-cols-head">
                        <span>Ida</span>
                        <span>Vol</span>
                        <span>Tot</span>
                    </span>
                )}
            </div>

            <div className="bk-teams">
                <TieTeamRow
                    team={tie.teamA}
                    leg1={tie.leg1Scores[0]}
                    leg2={tie.leg2Scores[0]}
                    total={tie.aggA}
                    pens={tie.pensA}
                    twoLegged={tie.twoLegged && !tie.placeholder}
                    won={wonA}
                    lost={lostA}
                />
                <TieTeamRow
                    team={tie.teamB}
                    leg1={tie.leg1Scores[1]}
                    leg2={tie.leg2Scores[1]}
                    total={tie.aggB}
                    pens={tie.pensB}
                    twoLegged={tie.twoLegged && !tie.placeholder}
                    won={wonB}
                    lost={lostB}
                />
            </div>
        </>
    );

    return (
        <article
            className={[
                'bk-card',
                isFinal         ? 'is-final'       : '',
                tie.live        ? 'is-live'        : '',
                tie.placeholder ? 'is-placeholder' : '',
            ].filter(Boolean).join(' ')}
        >
            {primaryHref ? (
                <Link className="bk-card-main" to={primaryHref}>
                    {body}
                </Link>
            ) : (
                <div className="bk-card-main">{body}</div>
            )}

            {tie.legs.length > 0 && (
                <div className="bk-card-foot">
                    {tie.legs.map(item => (
                        <Link
                            key={item.game.id}
                            className="bk-leg-link"
                            to={`/${leagueKey}/partida/${item.game.id}/lances`}
                        >
                            <span>{item.label}</span>
                            <ChevronIcon />
                        </Link>
                    ))}
                </div>
            )}
        </article>
    );
}

function PrelimStages({ prelimRounds, leagueKey }) {
    return (
        <div className="bk-prelims">
            {prelimRounds.map(round => (
                <section className="bk-prelim-section" key={round.stage}>
                    <h3 className="date-head">{round.label}</h3>
                    <div className="bk-prelim-grid">
                        {round.ties.map(tie => (
                            <TieCard key={tie.id} tie={tie} leagueKey={leagueKey} isFinal={false} />
                        ))}
                    </div>
                </section>
            ))}
        </div>
    );
}

export default function KnockoutBracket({ bracket, league }) {
    const { rounds, prelimRounds, champion, isProjected } = bracket;
    const [view, setView] = useState('main'); // 'main' | 'prelim'
    const [activeRoundIdx, setActiveRoundIdx] = useState(0);

    const scrollerRef = useRef(null);
    const colRefs     = useRef([]);
    const pillsRail   = useHorizontalRail();

    const maxTies = Math.max(1, ...rounds.map(r => r.ties.length));
    const SLOT_H  = 138;
    const treeHeight = maxTies * SLOT_H;

    const jumpToRound = idx => {
        setActiveRoundIdx(idx);
        const col = colRefs.current[idx];
        const box = scrollerRef.current;
        if (col && box) {
            box.scrollTo({ left: col.offsetLeft - 4, behavior: 'smooth' });
        }
    };

    return (
        <div className="bk-wrap" style={{ '--accent': league.accent }}>
            {/* Barra superior: seletor de fase preliminar (se houver) + atalhos das fases */}
            <div className="bk-toolbar">
                {prelimRounds.length > 0 && (
                    <div className="bk-switch" role="tablist" aria-label="Etapa do mata-mata">
                        <button
                            type="button"
                            className={'bk-switch-btn' + (view === 'main' ? ' active' : '')}
                            onClick={() => setView('main')}
                        >
                            Chave principal
                        </button>
                        <button
                            type="button"
                            className={'bk-switch-btn' + (view === 'prelim' ? ' active' : '')}
                            onClick={() => setView('prelim')}
                        >
                            Fases preliminares
                        </button>
                    </div>
                )}

                {view === 'main' && rounds.length > 1 && (
                    <div className="bk-jump" {...pillsRail}>
                        {rounds.map((r, idx) => (
                            <button
                                key={r.stage}
                                type="button"
                                className={'bk-jump-btn' + (activeRoundIdx === idx ? ' active' : '')}
                                onClick={() => jumpToRound(idx)}
                            >
                                {r.short || r.label}
                                <span className="bk-jump-count">{r.ties.length}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {isProjected && view === 'main' && (
                <div className="bk-banner">
                    <span className="bk-banner-tag">Projeção</span>
                    <span>
                        Simulação do chaveamento com base na classificação atual. Os confrontos oficiais
                        entram automaticamente assim que o sorteio do mata-mata for realizado.
                    </span>
                </div>
            )}

            {champion && view === 'main' && (
                <div className="bk-champion">
                    <span className="bk-champ-icon"><TrophyIcon /></span>
                    <Crest className="bk-champ-crest" src={champion.crest} size={30} />
                    <div className="bk-champ-info">
                        <span className="bk-champ-label">Campeão · {league.short}</span>
                        <strong className="bk-champ-name">{champion.full || champion.name}</strong>
                    </div>
                </div>
            )}

            {view === 'prelim' ? (
                <PrelimStages prelimRounds={prelimRounds} leagueKey={league.key} />
            ) : (
                <div className="bk-scroller" ref={scrollerRef}>
                    <div className="bk-tree">
                        {rounds.map((round, colIdx) => {
                            const hasIncoming = colIdx > 0;
                            const isLast      = colIdx === rounds.length - 1;
                            return (
                                <section
                                    key={round.stage}
                                    ref={el => { colRefs.current[colIdx] = el; }}
                                    className={`bk-col mode-${round.mode}${hasIncoming ? ' has-in' : ''}`}
                                >
                                    <header className="bk-col-head">
                                        <h3 className="bk-col-title">{round.label}</h3>
                                        <span className="bk-col-count">
                                            {round.ties.length} {round.ties.length === 1 ? 'jogo' : 'confrontos'}
                                        </span>
                                    </header>

                                    <div
                                        className="bk-col-body"
                                        style={{ height: `${treeHeight}px` }}
                                    >
                                        {round.ties.map((tie, slotIdx) => (
                                            <div
                                                key={tie.id}
                                                className={`bk-slot ${slotIdx % 2 === 0 ? 'is-even' : 'is-odd'}`}
                                            >
                                                <TieCard
                                                    tie={tie}
                                                    leagueKey={league.key}
                                                    isFinal={isLast}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

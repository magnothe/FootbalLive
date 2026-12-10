import { Link } from 'react-router-dom';
import { hasKnockoutSupport } from '../api/bracket.js';
import { BracketIcon, ChevronIcon } from '../components/Icons.jsx';
import StandingsTable from '../components/StandingsTable.jsx';
import { useLeagueData } from '../store/LeagueDataContext.jsx';

export default function StandingsPage() {
    const { league, state, games } = useLeagueData();
    const hasKnockout = hasKnockoutSupport(league, games);

    if (state.standingsLoading && !state.standings) return <p className="empty">Carregando…</p>;

    return (
        <>
            {hasKnockout && (
                <Link className="ko-cta" to={`/${league.key}/mata-mata`} style={{ '--accent': league.accent }}>
                    <span className="ko-cta-icon"><BracketIcon /></span>
                    <span className="ko-cta-text">
                        <strong>Mapa do mata-mata</strong>
                        <span>Ver chaveamento completo e confrontos eliminatórios</span>
                    </span>
                    <ChevronIcon />
                </Link>
            )}
            <StandingsTable tables={state.standings || []} league={league} />
        </>
    );
}

import { useEffect, useMemo } from 'react';
import { Navigate } from 'react-router-dom';
import { buildBracket, hasKnockoutSupport, hasRealKnockoutGames } from '../api/bracket.js';
import KnockoutBracket from '../components/KnockoutBracket.jsx';
import { useLeagueData } from '../store/LeagueDataContext.jsx';

export default function KnockoutPage() {
    const { league, state, games, ensureStandings } = useLeagueData();

    const supported = hasKnockoutSupport(league, games);
    const hasReal   = hasRealKnockoutGames(games);

    // Se a fase eliminatória ainda não começou (ex.: Fase de Liga em andamento),
    // busca a classificação para projetar o chaveamento com os clubes atuais.
    useEffect(() => {
        if (supported && state.seasonAt > 0 && !hasReal) {
            ensureStandings(league.key);
        }
    }, [supported, state.seasonAt, hasReal, league.key, ensureStandings]);

    const bracket = useMemo(
        () => (supported ? buildBracket(league, games, state.standings) : null),
        [supported, league, games, state.standings],
    );

    if (!supported && state.seasonAt > 0) {
        return <Navigate to={`/${league.key}/classificacao`} replace />;
    }

    if ((state.seasonLoading && !state.seasonAt) || (!hasReal && state.standingsLoading && !state.standings)) {
        return <p className="empty">Carregando o mapa do mata-mata…</p>;
    }

    if (!bracket) return null;

    return <KnockoutBracket bracket={bracket} league={league} />;
}

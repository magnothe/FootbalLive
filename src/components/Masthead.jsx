import { Link } from 'react-router-dom';
import { TZ } from '../api/dates.js';
import { LEAGUES } from '../api/leagues.js';
import { useLeagueData } from '../store/LeagueDataContext.jsx';
import Logo from './Logo.jsx';
import './Masthead.css';

export default function Masthead() {
    const { activeLeague, liveCountOf, syncLabel } = useLeagueData();
    const anyLive = LEAGUES.some(l => liveCountOf(l.key) > 0);

    const today = new Date().toLocaleDateString('pt-BR', {
        timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });

    return (
        <header className="masthead">
            <div className="shell mast-inner">
                {/* o logo leva de volta para a tela de hoje do campeonato ativo */}
                <Link className="wordmark-link" to={`/${activeLeague}/hoje`} aria-label="FootballLive — ir para os jogos de hoje">
                    <h1 className="mast-heading">
                        <Logo live={anyLive} />
                    </h1>
                </Link>
                <p className="mast-meta">
                    <span>{today}</span>
                    <span className="sep" />
                    <span>{syncLabel}</span>
                </p>
            </div>
        </header>
    );
}

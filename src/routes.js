/* ──────────────────────────────────────────────
   routes.js — As telas do site e seus endereços

   Cada aba do projeto original virou uma tela com URL própria:
     /bra1/hoje  /lib/mata-mata  /eng1/classificacao ...
   ────────────────────────────────────────────── */

import { LEAGUE_BY_KEY } from './api/leagues.js';

export const TABS = [
    { id: 'today',     path: 'hoje',          label: 'Hoje'                           },
    { id: 'past',      path: 'resultados',    label: 'Resultados'                     },
    { id: 'upcoming',  path: 'proximos',      label: 'Próximos'                       },
    { id: 'standings', path: 'classificacao', label: 'Classificação'                  },
    { id: 'knockout',  path: 'mata-mata',     label: 'Mata-mata', knockoutOnly: true  },
    { id: 'scorers',   path: 'artilharia',    label: 'Artilharia'                     },
    { id: 'cards',     path: 'cartoes',       label: 'Cartões'                        },
];

export const TAB_BY_PATH = Object.fromEntries(TABS.map(t => [t.path, t]));
export const TAB_BY_ID   = Object.fromEntries(TABS.map(t => [t.id, t]));

/** Endereço de uma tela: pathFor('lib', 'knockout') → '/lib/mata-mata' */
export function pathFor(leagueKey, tabId) {
    let tab = TAB_BY_ID[tabId] || TABS[0];
    if (tab.knockoutOnly) {
        const league = LEAGUE_BY_KEY[leagueKey];
        if (!league || !league.knockout) tab = TAB_BY_ID.standings;
    }
    return `/${leagueKey}/${tab.path}`;
}

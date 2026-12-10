/* ──────────────────────────────────────────────
   bracket.js — Construção e alinhamento da árvore de mata-mata

   Transforma a lista plana de partidas da ESPN em confrontos (ida + volta ou
   jogo único), calcula placar agregado, pênaltis e classificado, e alinha as
   colunas de trás para frente (Final → Semifinal → Quartas → Oitavas → Playoffs)
   para que as linhas da chave conectem cada vencedor ao seu confronto seguinte.
   ────────────────────────────────────────────── */

import { CREST_FALLBACK } from './leagues.js';

export const ROUND_LABELS = {
    'knockout-round-playoffs': 'Playoffs',
    'round-of-32':             '16-avos',
    'round-of-16':             'Oitavas de final',
    'quarterfinals':           'Quartas de final',
    'semifinals':              'Semifinais',
    'finals':                  'Final',
    'final':                   'Final',
    'first-stage':             '1ª fase preliminar',
    'second-stage':            '2ª fase preliminar',
    'third-stage':             '3ª fase preliminar',
    '1st-qualifying-round':    '1ª pré-eliminatória',
    '2nd-qualifying-round':    '2ª pré-eliminatória',
    '3rd-qualifying-round':    '3ª pré-eliminatória',
    'playoff-round':           'Playoffs preliminares',
};

export const ROUND_SHORT = {
    'knockout-round-playoffs': 'Playoffs',
    'round-of-32':             '16-avos',
    'round-of-16':             'Oitavas',
    'quarterfinals':           'Quartas',
    'semifinals':              'Semifinais',
    'finals':                  'Final',
    'final':                   'Final',
};

const MAIN_STAGE_ORDER = [
    'knockout-round-playoffs',
    'round-of-16',
    'quarterfinals',
    'semifinals',
    'final',
];

const PRELIM_STAGE_ORDER = [
    '1st-qualifying-round',
    '2nd-qualifying-round',
    '3rd-qualifying-round',
    'playoff-round',
    'first-stage',
    'second-stage',
    'third-stage',
];

const MAIN_KO_SET = new Set([...MAIN_STAGE_ORDER, 'round-of-32', 'finals']);

const FORMAT_ROUNDS = {
    'conmebol-lib':  ['round-of-16', 'quarterfinals', 'semifinals', 'final'],
    'conmebol-sula': ['knockout-round-playoffs', 'round-of-16', 'quarterfinals', 'semifinals', 'final'],
    'uefa':          ['knockout-round-playoffs', 'round-of-16', 'quarterfinals', 'semifinals', 'final'],
};

const EXPECTED_SLOTS = {
    'knockout-round-playoffs': 8,
    'round-of-16':             8,
    'quarterfinals':           4,
    'semifinals':              2,
    'final':                   1,
};

export function hasKnockoutSupport(league, games = []) {
    if (league && league.knockout) return true;
    return games.some(g => MAIN_KO_SET.has(g.stage));
}

export function hasRealKnockoutGames(games = []) {
    return games.some(g => MAIN_KO_SET.has(g.stage));
}

function isRealTeamId(id) {
    return !!id && id !== '0' && !id.startsWith('-');
}

function makePlaceholderTeam(label = 'A definir', seed = '') {
    return {
        id:    '',
        name:  label,
        short: label,
        crest: CREST_FALLBACK,
        seed,
        tbd:   true,
    };
}

function makePlaceholderTie(stage, idx, labelA = 'A definir', labelB = 'A definir', twoLegged = stage !== 'final') {
    return {
        id:          `tbd-${stage}-${idx}`,
        stage,
        placeholder: true,
        twoLegged,
        teamA:       typeof labelA === 'object' ? labelA : makePlaceholderTeam(labelA),
        teamB:       typeof labelB === 'object' ? labelB : makePlaceholderTeam(labelB),
        leg1Scores:  [null, null],
        leg2Scores:  [null, null],
        aggA:        null,
        aggB:        null,
        pensA:       null,
        pensB:       null,
        winner:      null,
        live:        false,
        finished:    false,
        legs:        [],
    };
}

function sideScoreFor(game, teamId, fallbackSide) {
    if (game.state === 'pre') return null;
    if (isRealTeamId(teamId)) {
        if (game.home.id === teamId) return game.home.score ?? 0;
        if (game.away.id === teamId) return game.away.score ?? 0;
    }
    const side = fallbackSide === 'home' ? game.home : game.away;
    return side.score ?? 0;
}

function sidePensFor(game, teamId, fallbackSide) {
    if (!game) return null;
    if (isRealTeamId(teamId)) {
        if (game.home.id === teamId) return game.home.pens;
        if (game.away.id === teamId) return game.away.pens;
    }
    const side = fallbackSide === 'home' ? game.home : game.away;
    return side.pens;
}

/** Agrupa partidas de uma mesma fase em confrontos (1 ou 2 jogos). */
export function groupStageTies(stageGames, stage, nextStageTeamIds = null) {
    const sorted = stageGames.slice().sort((a, b) => (a.leg - b.leg) || (a.date - b.date));
    const groups = new Map();
    let ungroupedIdx = 0;

    sorted.forEach(g => {
        const idA = isRealTeamId(g.home.id) ? g.home.id : '';
        const idB = isRealTeamId(g.away.id) ? g.away.id : '';
        const key = (idA && idB)
            ? [idA, idB].sort().join('::')
            : `single-${ungroupedIdx++}-${g.id}`;

        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(g);
    });

    return [...groups.values()].map(legs => {
        legs.sort((a, b) => (a.leg - b.leg) || (a.date - b.date));
        const leg1 = legs[0];
        const leg2 = legs[1] || null;

        const isFinalSingle = stage === 'final' || stage === '3rd-place';
        const twoLegged = !!leg2 || (!isFinalSingle && leg1.leg > 0);

        const teamA = {
            id:    leg1.home.id,
            name:  leg1.home.short || leg1.home.name,
            full:  leg1.home.name,
            crest: leg1.home.crest,
            tbd:   !isRealTeamId(leg1.home.id),
        };
        const teamB = {
            id:    leg1.away.id,
            name:  leg1.away.short || leg1.away.name,
            full:  leg1.away.name,
            crest: leg1.away.crest,
            tbd:   !isRealTeamId(leg1.away.id),
        };

        const a1 = sideScoreFor(leg1, teamA.id, 'home');
        const b1 = sideScoreFor(leg1, teamB.id, 'away');
        const a2 = leg2 ? sideScoreFor(leg2, teamA.id, 'away') : null;
        const b2 = leg2 ? sideScoreFor(leg2, teamB.id, 'home') : null;

        const hasAnyScore = a1 != null || a2 != null;
        const aggA = hasAnyScore ? (a1 ?? 0) + (a2 ?? 0) : null;
        const aggB = hasAnyScore ? (b1 ?? 0) + (b2 ?? 0) : null;

        const decisiveGame = leg2 || leg1;
        const pensA = sidePensFor(decisiveGame, teamA.id, leg2 ? 'away' : 'home');
        const pensB = sidePensFor(decisiveGame, teamB.id, leg2 ? 'home' : 'away');

        const live = legs.some(g => g.live);
        const finished = twoLegged
            ? (leg2 ? leg2.finished : false)
            : leg1.finished;

        let winner = null;
        if (finished && aggA != null && aggB != null) {
            if (aggA > aggB) winner = 'A';
            else if (aggB > aggA) winner = 'B';
            else if (pensA != null && pensB != null) {
                if (pensA > pensB) winner = 'A';
                else if (pensB > pensA) winner = 'B';
            }
        }
        if (!winner && nextStageTeamIds) {
            const aInNext = isRealTeamId(teamA.id) && nextStageTeamIds.has(teamA.id);
            const bInNext = isRealTeamId(teamB.id) && nextStageTeamIds.has(teamB.id);
            if (aInNext && !bInNext) winner = 'A';
            else if (bInNext && !aInNext) winner = 'B';
        }

        const legItems = legs.map((g, idx) => ({
            label: twoLegged ? (idx === 0 ? 'Ida' : 'Volta') : 'Ficha',
            game:  g,
        }));

        return {
            id:          legs.map(g => g.id).join('-'),
            stage,
            placeholder: false,
            twoLegged,
            teamA,
            teamB,
            leg1Scores:  [a1, b1],
            leg2Scores:  [a2, b2],
            aggA,
            aggB,
            pensA,
            pensB,
            winner,
            live,
            finished,
            legs:        legItems,
        };
    });
}

function normalizeStageKey(stage) {
    return stage === 'finals' ? 'final' : stage;
}

/** Alinha as fases binárias (8 → 4 → 2 → 1) de trás para frente a partir da Final. */
function alignBinaryTree(tiesByStage, binaryStages) {
    const aligned = {};
    const lastStage = binaryStages[binaryStages.length - 1];
    const lastExpected = EXPECTED_SLOTS[lastStage] || 1;
    const lastPool = [...(tiesByStage[lastStage] || [])];

    aligned[lastStage] = Array.from({ length: lastExpected }, (_, i) =>
        lastPool[i] || makePlaceholderTie(lastStage, i, 'A definir', 'A definir', false));

    for (let s = binaryStages.length - 2; s >= 0; s--) {
        const currStage = binaryStages[s];
        const nextStage = binaryStages[s + 1];
        const parents   = aligned[nextStage];
        const expected  = parents.length * 2;
        const pool      = [...(tiesByStage[currStage] || [])];
        const slots     = new Array(expected).fill(null);

        const takeByTeam = teamId => {
            if (!isRealTeamId(teamId)) return null;
            const idx = pool.findIndex(t => t.teamA.id === teamId || t.teamB.id === teamId);
            if (idx === -1) return null;
            return pool.splice(idx, 1)[0];
        };

        parents.forEach((parent, pIdx) => {
            if (!parent.placeholder) {
                slots[pIdx * 2]     = takeByTeam(parent.teamA.id);
                slots[pIdx * 2 + 1] = takeByTeam(parent.teamB.id);
            }
        });

        for (let i = 0; i < expected; i++) {
            if (!slots[i]) {
                slots[i] = pool.length
                    ? pool.shift()
                    : makePlaceholderTie(currStage, i);
            }
        }
        aligned[currStage] = slots;
    }

    return aligned;
}

/** Alinha Playoffs (8) 1-para-1 com as Oitavas (8). */
function alignPlayoffsToR16(playoffTies, r16Slots) {
    const pool = [...playoffTies];
    const expected = r16Slots.length;
    const slots = new Array(expected).fill(null);

    const takeMatching = r16Tie => {
        if (!r16Tie || r16Tie.placeholder) return null;
        const ids = [r16Tie.teamA.id, r16Tie.teamB.id].filter(isRealTeamId);
        if (!ids.length) return null;
        const idx = pool.findIndex(t => ids.includes(t.teamA.id) || ids.includes(t.teamB.id));
        if (idx === -1) return null;
        return pool.splice(idx, 1)[0];
    };

    r16Slots.forEach((r16Tie, i) => {
        slots[i] = takeMatching(r16Tie);
    });

    for (let i = 0; i < expected; i++) {
        if (!slots[i]) {
            slots[i] = pool.length
                ? pool.shift()
                : makePlaceholderTie('knockout-round-playoffs', i);
        }
    }
    return slots;
}

/* ──────────────────────────────
   Projeção pela classificação atual (quando a fase de grupos/liga ainda está rolando)
────────────────────────────── */

function teamFromStanding(entry, seedLabel) {
    if (!entry) return makePlaceholderTeam(seedLabel, seedLabel);
    return {
        id:    entry.id,
        name:  entry.name,
        full:  entry.name,
        crest: entry.crest || CREST_FALLBACK,
        seed:  seedLabel,
        tbd:   false,
    };
}

function buildProjectedBracket(league, standings) {
    const format = league.knockout || 'uefa';

    if (format === 'uefa') {
        const table = (standings && standings[0] && standings[0].teams) || [];
        const at = rank => teamFromStanding(table[rank - 1], `${rank}º`);

        // Chaveamento estrutural UEFA (1/2 em lados opostos, playoffs 9º–24º cruzados)
        const playoffPairs = [
            [16, 17], [9, 24], [12, 21], [13, 20],
            [14, 19], [11, 22], [10, 23], [15, 18],
        ];
        const r16TopSeeds = [1, 8, 5, 4, 3, 6, 7, 2];

        const playoffs = playoffPairs.map(([sA, sB], i) =>
            makePlaceholderTie('knockout-round-playoffs', i, at(sA), at(sB), true));

        const r16 = r16TopSeeds.map((seed, i) => {
            const [sA, sB] = playoffPairs[i];
            return makePlaceholderTie(
                'round-of-16',
                i,
                at(seed),
                makePlaceholderTeam(`Vencedor ${sA}º × ${sB}º`, 'PO'),
                true,
            );
        });

        const qf = Array.from({ length: 4 }, (_, i) =>
            makePlaceholderTie('quarterfinals', i, `Vencedor Oitavas ${i * 2 + 1}`, `Vencedor Oitavas ${i * 2 + 2}`, true));
        const sf = Array.from({ length: 2 }, (_, i) =>
            makePlaceholderTie('semifinals', i, `Vencedor Quartas ${i * 2 + 1}`, `Vencedor Quartas ${i * 2 + 2}`, true));
        const fin = [makePlaceholderTie('final', 0, 'Vencedor Semifinal 1', 'Vencedor Semifinal 2', false)];

        return [
            { stage: 'knockout-round-playoffs', label: ROUND_LABELS['knockout-round-playoffs'], short: ROUND_SHORT['knockout-round-playoffs'], mode: 'feed-1to1', ties: playoffs },
            { stage: 'round-of-16',             label: ROUND_LABELS['round-of-16'],             short: ROUND_SHORT['round-of-16'],             mode: 'binary',    ties: r16      },
            { stage: 'quarterfinals',           label: ROUND_LABELS['quarterfinals'],           short: ROUND_SHORT['quarterfinals'],           mode: 'binary',    ties: qf       },
            { stage: 'semifinals',              label: ROUND_LABELS['semifinals'],              short: ROUND_SHORT['semifinals'],              mode: 'binary',    ties: sf       },
            { stage: 'final',                   label: ROUND_LABELS['final'],                   short: ROUND_SHORT['final'],                   mode: 'final',     ties: fin      },
        ];
    }

    // CONMEBOL Libertadores / Sul-Americana (8 grupos A..H)
    const groups = standings || [];
    const groupTeam = (gIdx, pos) => {
        const g = groups[gIdx];
        const letter = String.fromCharCode(65 + gIdx);
        const label = `${pos}º Gr. ${letter}`;
        return teamFromStanding(g && g.teams && g.teams[pos - 1], label);
    };

    const crossOrder = [[0, 7], [3, 4], [1, 6], [2, 5], [5, 2], [6, 1], [4, 3], [7, 0]];
    const rounds = [];

    if (format === 'conmebol-sula') {
        const playoffs = crossOrder.map(([, g2], i) =>
            makePlaceholderTie(
                'knockout-round-playoffs',
                i,
                groupTeam(g2, 2),
                makePlaceholderTeam(`3º da Libertadores`, 'LIB'),
                true,
            ));
        rounds.push({
            stage: 'knockout-round-playoffs',
            label: ROUND_LABELS['knockout-round-playoffs'],
            short: ROUND_SHORT['knockout-round-playoffs'],
            mode:  'feed-1to1',
            ties:  playoffs,
        });
    }

    const r16 = crossOrder.map(([g1, g2], i) =>
        makePlaceholderTie(
            'round-of-16',
            i,
            groupTeam(g1, 1),
            format === 'conmebol-sula'
                ? makePlaceholderTeam(`Vencedor Playoff ${i + 1}`, 'PO')
                : groupTeam(g2, 2),
            true,
        ));
    const qf = Array.from({ length: 4 }, (_, i) =>
        makePlaceholderTie('quarterfinals', i, `Vencedor Oitavas ${i * 2 + 1}`, `Vencedor Oitavas ${i * 2 + 2}`, true));
    const sf = Array.from({ length: 2 }, (_, i) =>
        makePlaceholderTie('semifinals', i, `Vencedor Quartas ${i * 2 + 1}`, `Vencedor Quartas ${i * 2 + 2}`, true));
    const fin = [makePlaceholderTie('final', 0, 'Vencedor Semifinal 1', 'Vencedor Semifinal 2', false)];

    rounds.push(
        { stage: 'round-of-16',   label: ROUND_LABELS['round-of-16'],   short: ROUND_SHORT['round-of-16'],   mode: 'binary', ties: r16 },
        { stage: 'quarterfinals', label: ROUND_LABELS['quarterfinals'], short: ROUND_SHORT['quarterfinals'], mode: 'binary', ties: qf  },
        { stage: 'semifinals',    label: ROUND_LABELS['semifinals'],    short: ROUND_SHORT['semifinals'],    mode: 'binary', ties: sf  },
        { stage: 'final',         label: ROUND_LABELS['final'],         short: ROUND_SHORT['final'],         mode: 'final',  ties: fin },
    );

    return rounds;
}

/* ──────────────────────────────
   Ponto de entrada principal
────────────────────────────── */

export function buildBracket(league, games = [], standings = null) {
    const prelimRounds = PRELIM_STAGE_ORDER
        .map(stage => {
            const list = games.filter(g => g.stage === stage);
            if (!list.length) return null;
            return {
                stage,
                label: ROUND_LABELS[stage] || stage,
                ties:  groupStageTies(list, stage),
            };
        })
        .filter(Boolean);

    const hasReal = hasRealKnockoutGames(games);

    if (!hasReal) {
        return {
            isProjected:  true,
            rounds:       buildProjectedBracket(league, standings),
            prelimRounds,
            champion:     null,
        };
    }

    // Coleta partidas das fases principais de mata-mata (unificando 'finals' em 'final')
    const rawByStage = {};
    games.forEach(g => {
        if (!MAIN_KO_SET.has(g.stage)) return;
        const key = normalizeStageKey(g.stage);
        (rawByStage[key] || (rawByStage[key] = [])).push(g);
    });

    // Descobre quais fases compõem a árvore desta competição
    const configured = FORMAT_ROUNDS[league && league.knockout];
    const presentOrdered = MAIN_STAGE_ORDER.filter(s => rawByStage[s] && rawByStage[s].length);
    let stageList;
    if (configured) {
        stageList = [...configured];
        if (stageList[0] === 'knockout-round-playoffs' && !rawByStage['knockout-round-playoffs'] && rawByStage['round-of-16']) {
            stageList.shift();
        }
    } else {
        const earliest = MAIN_STAGE_ORDER.findIndex(s => presentOrdered.includes(s));
        stageList = MAIN_STAGE_ORDER.slice(Math.max(0, earliest));
    }

    // Conjunto de times da fase seguinte, para desempate de segurança
    const teamIdsInStage = {};
    stageList.forEach(s => {
        const set = new Set();
        (rawByStage[s] || []).forEach(g => {
            if (isRealTeamId(g.home.id)) set.add(g.home.id);
            if (isRealTeamId(g.away.id)) set.add(g.away.id);
        });
        teamIdsInStage[s] = set;
    });

    const tiesByStage = {};
    stageList.forEach((s, idx) => {
        const nextSet = idx + 1 < stageList.length ? teamIdsInStage[stageList[idx + 1]] : null;
        const hadPluralFinals = s === 'final' && games.some(g => g.stage === 'finals');
        tiesByStage[s] = groupStageTies(rawByStage[s] || [], hadPluralFinals ? 'finals' : s, nextSet);
    });

    const hasPlayoffs = stageList[0] === 'knockout-round-playoffs';
    const binaryStages = hasPlayoffs ? stageList.slice(1) : stageList;

    const alignedBinary = alignBinaryTree(tiesByStage, binaryStages);
    const alignedAll = { ...alignedBinary };
    if (hasPlayoffs) {
        alignedAll['knockout-round-playoffs'] = alignPlayoffsToR16(
            tiesByStage['knockout-round-playoffs'] || [],
            alignedBinary['round-of-16'] || [],
        );
    }

    const rounds = stageList.map((stage, idx) => {
        const isLast = idx === stageList.length - 1;
        const mode = isLast
            ? 'final'
            : (stage === 'knockout-round-playoffs' ? 'feed-1to1' : 'binary');
        return {
            stage,
            label: ROUND_LABELS[stage] || stage,
            short: ROUND_SHORT[stage] || stage,
            mode,
            ties:  alignedAll[stage] || [],
        };
    });

    const finalRound = rounds[rounds.length - 1];
    const finalTie   = finalRound && finalRound.ties[0];
    const champion   = finalTie && finalTie.winner === 'A'
        ? finalTie.teamA
        : finalTie && finalTie.winner === 'B'
            ? finalTie.teamB
            : null;

    return {
        isProjected:  false,
        rounds,
        prelimRounds,
        champion,
    };
}

import { useId } from 'react';
import './Logo.css';

/**
 * Marca oficial do FootballLive:
 * bola geométrica editorial com núcleo na cor do campeonato ativo (--accent)
 * e ponto de transmissão ao vivo no canto superior direito.
 */
export default function Logo({ live = false }) {
    const uid = useId().replace(/:/g, '');
    const cutoutId = `logo-cutout-${uid}`;
    const clipId   = `logo-clip-${uid}`;

    return (
        <span className={`brand-lockup${live ? ' is-live' : ''}`}>
            <svg className="brand-mark" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <defs>
                    <mask id={cutoutId}>
                        <rect width="64" height="64" fill="#fff" />
                        <circle cx="47.5" cy="16.5" r="8.6" fill="#000" />
                    </mask>
                    <clipPath id={clipId}>
                        <circle cx="29.5" cy="34.5" r="17.6" />
                    </clipPath>
                </defs>

                <rect className="brand-badge-bg" x="2" y="2" width="60" height="60" rx="15" />
                <rect className="brand-badge-border" x="2.75" y="2.75" width="58.5" height="58.5" rx="14.25" strokeWidth="1.5" />

                <g mask={`url(#${cutoutId})`}>
                    <g clipPath={`url(#${clipId})`}>
                        <circle cx="29.5" cy="34.5" r="17.6" fill="#17191f" />
                        <g fill="#ededef">
                            <polygon points="29.5,21.9 23.06,17.27 29.5,15 35.94,17.27" />
                            <polygon points="41.48,30.61 43.9,23.05 48.05,28.47 47.88,35.3" />
                            <polygon points="36.91,44.69 44.84,44.66 40.96,50.28 34.42,52.23" />
                            <polygon points="22.09,44.69 24.58,52.23 18.04,50.28 14.16,44.66" />
                            <polygon points="17.52,30.61 11.12,35.3 10.95,28.47 15.1,23.05" />
                        </g>
                        <g stroke="#ededef" strokeWidth="2.15" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M 29.5 27 L 29.5 21.9 M 23.06 17.27 L 29.5 21.9 L 35.94 17.27" />
                            <path d="M 36.63 32.18 L 41.48 30.61 M 43.9 23.05 L 41.48 30.61 L 47.88 35.3" />
                            <path d="M 33.91 40.57 L 36.91 44.69 M 44.84 44.66 L 36.91 44.69 L 34.42 52.23" />
                            <path d="M 25.09 40.57 L 22.09 44.69 M 24.58 52.23 L 22.09 44.69 L 14.16 44.66" />
                            <path d="M 22.37 32.18 L 17.52 30.61 M 11.12 35.3 L 17.52 30.61 L 15.1 23.05" />
                        </g>
                        <polygon
                            className="brand-core"
                            points="29.5,27 36.63,32.18 33.91,40.57 25.09,40.57 22.37,32.18"
                            stroke="#ededef"
                            strokeWidth="2.15"
                            strokeLinejoin="round"
                        />
                    </g>
                    <circle cx="29.5" cy="34.5" r="17.5" stroke="#ededef" strokeWidth="3.1" />
                </g>

                <circle className="brand-beacon" cx="47.5" cy="16.5" r="5.2" />
            </svg>

            <span className="brand-text">
                <span className="wordmark">Football<em>Live</em></span>
            </span>
        </span>
    );
}

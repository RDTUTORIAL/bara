import { useId } from 'react'
type Mark = { className?: string }

const flame =
  'M23 1c4 14-13 17-10 31-4-1-5-6-5-10C-2 35 4 52 20 54c-6-9 3-13 5-22 8 9 8 14 4 22 19-4 23-25 11-37 1 6-1 9-4 10C39 15 32 7 23 1Z'

export function Wordmark({ className }: Mark) {
  const a = useId()
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 206 60"
      fill="currentColor"
      fillRule="evenodd"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <path
          id={a}
          d="M1 53C1 49 5 50 7 44L20 9C22 2 24 2 33 2C38 2 39 4 41 9L54 45C56 50 60 49 60 53Q60 57 55 57H34Q29 57 29 53C29 50 34 50 33 46L32 42H18L17 46C16 50 21 50 21 53Q21 57 16 57H6Q1 57 1 53ZM20 34Q17 30 23 25Q22 29 25 26L27 17Q35 28 30 34Z"
        />
      </defs>
      <path d="M1 6Q1 2 6 2H30C45 2 51 7 51 16Q51 25 40 28Q53 30 53 41C53 52 44 57 30 57H6Q1 57 1 53C1 50 6 50 6 46V13C6 9 1 9 1 6ZM24 12V25H26C33 25 33 10 26 10Q24 10 24 12ZM24 32V46Q24 49 27 49C35 49 35 32 27 32Z" />
      <use href={'#' + a} x="47" />
      <path d="M101 6Q101 2 106 2H130Q152 2 152 17Q152 28 140 30C155 32 148 46 156 50C162 53 156 59 147 59C126 59 137 35 126 35H124V46C124 50 129 50 129 53Q129 57 124 57H106Q101 57 101 53C101 50 106 50 106 46V13C106 9 101 9 101 6ZM124 13V27H126C135 27 135 10 126 10Q124 10 124 13Z" />
      <use href={'#' + a} x="146" />
    </svg>
  )
}
export function Flame({ className }: Mark) {
  return (
    <svg viewBox="0 0 48 56" className={className} fill="currentColor" aria-hidden="true">
      <path d={flame} />
    </svg>
  )
}

export function Seal({ className = '' }: { className?: string }) {
  const ring = useId()
  return (
    <svg
      viewBox="0 0 148 148"
      className={className}
      role="img"
      aria-label="BARA · Selalu Panas! · Pizza Kayu Bakar"
      fill="currentColor"
    >
      <defs>
        <path id={ring + 'top'} d="M 17,74 A57,57 0 1 1 131,74" />
        <path id={ring + 'bottom'} d="M 8,74 A66,66 0 0 0 140,74" />
      </defs>
      <g stroke="currentColor" fill="none">
        <circle cx="74" cy="74" r="72" strokeWidth="2.5" />
        <circle cx="74" cy="74" r="68.5" strokeDasharray="1 3" strokeWidth="1.4" />
        <circle cx="74" cy="74" r="50" strokeWidth="1.6" />
      </g>
      <g textAnchor="middle" fontFamily="Fraunces, serif" fontWeight="760">
        <text fontSize="15" letterSpacing=".7">
          <textPath href={'#' + ring + 'top'} startOffset="50%">
            BARA · Selalu Panas!
          </textPath>
        </text>
        <text fontSize="14.5" letterSpacing="1.25">
          <textPath href={'#' + ring + 'bottom'} startOffset="50%">
            Pizza Kayu Bakar
          </textPath>
        </text>
      </g>
      <path d="m13 68 2 6 5 2-5 2-2 6-2-6-5-2 5-2Zm122 0 2 6 5 2-5 2-2 6-2-6-5-2 5-2Z" />
      <path transform="translate(42 35) scale(1.35)" d={flame} />
    </svg>
  )
}

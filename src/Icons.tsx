const paths = {
  account: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-1a8 6 0 0 1 16 0v1',
  cart: 'M3 8h18l-1.4 11a2 2 0 0 1-2 1.7H6.4a2 2 0 0 1-2-1.7L3 8ZM8 10V6a4 4 0 0 1 8 0v4',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  close: 'm5 5 14 14M19 5 5 19',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  menu: 'M3 8h18M3 16h18',
  check: 'm4 12 5 5L20 6',
  down: 'm5 9 7 7 7-7',
  trash: 'M4 6h16m-11 0V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  chat: 'M20 12a8 8 0 0 1-12 7l-5 1 1.3-5A8.2 8.2 0 1 1 20 12ZM9 8c-2 1 2 9 6 7l-2-2-1 1-2-3 1-1-2-2Z',
  pin: 'M19 10c0 5-7 12-7 12s-7-7-7-12a7 7 0 0 1 14 0Zm-4.5 0a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0Z',
  outside: 'M5 19 19 5M6 5h13v13',
}
export function Icon({
  name,
  size = 22,
  className = '',
}: {
  name: keyof typeof paths
  size?: number
  className?: string
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}

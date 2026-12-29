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
  home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z',
  orders: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  flame: 'M12 21a6 6 0 0 0 6-6c0-5-5-6-4-12-4 2-5 6-4 9-1 0-2-1-2-3-1 2-2 3-2 6a6 6 0 0 0 6 6Z',
  pizza: 'M4 7c5-4 11-4 16 0l-8 14zM9 10h.01M14 9h.01M12 14h.01',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  card: 'M3 6h18v12H3zM3 10h18M7 14h3',
  chart: 'M4 20h16M7 16v-5M12 16V6M17 16V8',
  team: 'M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 20v-1a7 5 0 0 1 14 0v1M16 4a4 4 0 0 1 0 8M19 15a6 5 0 0 1 3 4v1',
  exit: 'M14 4h5v16h-5M3 12h11m-4-4 4 4-4 4',
  image: 'M3 5h18v14H3zM3 16l5-5 5 5 3-3 5 4M16 9h.01',
  outside: 'M5 19 19 5M6 5h13v13',
  bag: 'M5 8h14l1 13H4zM9 10V6a3 3 0 0 1 6 0v4',
  scooter: 'M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM20 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM9 18h6l3-3-3-10h-3M4 14c1-3 3-4 8-4v5',
  bell: 'M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',
  search: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM15.5 15.5 21 21',
  phone: 'M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2C11 21 3 13 3 5a2 2 0 0 1 2-2Z',
  edit: 'M4 20h4L20 8l-4-4L4 16zM13 7l4 4',
  eye: 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  hidden: 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM4 20 20 4',
  mail: 'M3 5h18v14H3zM3 7l9 6 9-6',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
  dough: 'M21 13a9 6 0 1 1-18 0 9 6 0 0 1 18 0ZM8 12c1-1.500 2.500-2 4-2M12 4V2M7 5 6 3M17 5l1-2',
  left: 'm15 5-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  refund: 'M4 9h11a5 5 0 0 1 0 10H8M8 5 4 9l4 4',
  alert: 'M12 3 2 20h20zM12 10v4M12 17h.01',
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
      width={size / 16 + 'rem'}
      height={size / 16 + 'rem'}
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

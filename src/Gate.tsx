import { useState, type ReactNode, type SubmitEvent } from 'react'
import { motion } from 'framer-motion'
import type { Access } from './access'
import { Seal } from './brand'
import { Icon } from './Icons'
import { inOut, Words } from './motion'
import { useReducedMotion } from './preference'
import './gate.css'

export function submit(access: Access, action: (data: FormData) => Promise<void>) {
  return (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    void access.run(() => action(fields))
  }
}

export function Status({ access }: { access: Access }) {
  return (
    <>
      <div aria-live="polite" className="access-notice">
        {access.notice}
      </div>
      {access.error && (
        <p className="error" role="alert">
          {access.error}
        </p>
      )}
      {!access.session &&
        (access.error ? (
          <button className="button outline" onClick={access.refresh}>
            Coba lagi
          </button>
        ) : (
          <p role="status" className="sr-only">
            Membuka sesi…
          </p>
        ))}
    </>
  )
}

export function Gate({
  title,
  access,
  scene,
  dark = false,
  above,
  children,
}: {
  title: string
  access: Access
  scene: ReactNode
  dark?: boolean
  above?: ReactNode
  children: ReactNode
}) {
  return (
    <div className={'gate' + (dark ? ' gate-dark' : '')}>
      <div className="gate-scene" aria-hidden="true">
        {scene}
      </div>
      <div className="gate-panel" aria-busy={access.busy || !access.session}>
        {above}
        <h1 aria-label={title}>
          <Words key={title}>{title}</Words>
        </h1>
        <Status access={access} />
        {(access.session || !access.error) && children}
      </div>
    </div>
  )
}

export function Email() {
  return (
    <label className="gate-field">
      <span>Email</span>
      <Icon name="mail" />
      <input required type="email" name="email" autoComplete="username" maxLength={254} />
    </label>
  )
}

const least = 8
export function Password({ fresh = false }: { fresh?: boolean }) {
  const [visible, setVisible] = useState(false)
  const [length, setLength] = useState(0)
  return (
    <div>
      <div className="gate-field">
        <label htmlFor="password">Kata sandi</label>
        <Icon name="lock" />
        <input
          id="password"
          type={visible ? 'text' : 'password'}
          name="password"
          autoComplete={fresh ? 'new-password' : 'current-password'}
          minLength={least}
          maxLength={128}
          required
          onChange={(event) => setLength(event.target.value.length)}
          aria-describedby={fresh ? 'password-hint' : undefined}
        />
        <button
          type="button"
          className="icon-button"
          aria-label={visible ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
          onClick={() => setVisible(!visible)}
        >
          <Icon name={visible ? 'hidden' : 'eye'} />
        </button>
      </div>
      {fresh && (
        <div className="gate-length">
          <span aria-hidden="true">
            {Array.from({ length: least }, (_, i) => (
              <i key={i} className={i < length ? 'on' : ''} />
            ))}
          </span>
          <small id="password-hint">Minimal {least} karakter</small>
        </div>
      )}
    </div>
  )
}

const plates = [
  ['margherita', 'basil-garlic'],
  ['matah', 'chili-lime'],
]
/** Two pizzas share one wheel; switching the form rolls one out and the other in. */
export function Wheel({ turned }: { turned: boolean }) {
  const reduced = useReducedMotion()
  const move = { duration: reduced ? 0 : 1.1, ease: inOut }
  return (
    <>
      <div className="gate-disc margherita" />
      <motion.div
        className="gate-disc matah"
        initial={false}
        animate={{ scale: turned ? 1 : 0 }}
        transition={move}
      />
      <div className="gate-ring" />
      <motion.div
        className="gate-wheel"
        initial={false}
        animate={{ rotate: turned ? -90 : 0 }}
        transition={move}
      >
        {plates.map(([pizza, prop]) => (
          <div className="gate-plate" key={pizza}>
            <img
              className="gate-pizza"
              src={'/img/pizza-' + pizza + '.webp'}
              srcSet={`/img/small/pizza-${pizza}.webp 640w, /img/pizza-${pizza}.webp 1600w`}
              sizes="(max-aspect-ratio: 5/4) 84vw, 50vw"
              width="1600"
              height="1600"
              alt=""
            />
            <img
              className="gate-prop"
              src={'/img/small/prop-' + prop + '.webp'}
              width="400"
              height="400"
              alt=""
            />
          </div>
        ))}
      </motion.div>
      <Seal className="gate-seal" />
    </>
  )
}

export function Oven() {
  return (
    <div className="gate-oven">
      <img src="/img/method-oven.webp" width="2000" height="1400" alt="" />
      <b />
      {Array.from({ length: 16 }, (_, i) => (
        <i
          key={i}
          style={{
            left: 38 + ((i * 7) % 26) + '%',
            animationDelay: -i * 0.47 + 's',
            animationDuration: 4 + (i % 5) * 0.8 + 's',
          }}
        />
      ))}
    </div>
  )
}

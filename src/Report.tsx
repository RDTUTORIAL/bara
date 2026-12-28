import { useEffect, useState } from 'react'
import type { Output } from '../apps/api/src/access/contracts'
import { AccessError, request, watchSession } from './access'
import { today } from './fulfillment'
import { Icon } from './Icons'
import { rupiah } from './order'
import { Head } from './Shift'

const full = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const move = (day: string, n: number) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10)

type Part = { label: string; value: number; text: string; tone: string }
function Split({ title, total, parts, empty }: { title: string; total: string; parts: Part[]; empty: string }) {
  const sum = parts.reduce((n, p) => n + p.value, 0)
  return (
    <section className="panel split-bar">
      <h2>{title}</h2>
      <p className="split-total">{total}</p>
      <div className="split-track" aria-hidden="true">
        {parts.map((p) => p.value > 0 && <span key={p.label} className={p.tone} style={{ flexGrow: p.value }} />)}
      </div>
      <ul>
        {parts.map((p) => (
          <li key={p.label}>
            <i className={p.tone} aria-hidden="true" />
            {p.label} <b>{p.text}</b>
          </li>
        ))}
      </ul>
      {!sum && <p>{empty}</p>}
    </section>
  )
}

export function Report() {
  const [date, setDate] = useState(today)
  const [report, setReport] = useState<Output<'dailyReport'>>()
  const [error, setError] = useState('')
  useEffect(() => {
    if (!date) return
    let active = true
    const stop = watchSession(async () => {
      try {
        const result = await request('dailyReport', { date })
        if (active) {
          setReport(result)
          setError('')
        }
      } catch (e) {
        if (active) {
          setReport(undefined)
          setError(e instanceof AccessError ? e.message : 'Laporan belum bisa dimuat. Dicoba lagi otomatis.')
        }
      }
    }, 60000)
    return () => {
      active = false
      stop()
    }
  }, [date])
  function pick(next: string) {
    if (next === date) return
    setDate(next)
    setError('')
    setReport(undefined)
  }
  return (
    <>
      <Head title="Laporan" note={date && full.format(new Date(date))}>
        <div className="date-step">
          <button type="button" className="icon-button" aria-label="Hari sebelumnya" onClick={() => pick(move(date || today(), -1))}>
            <Icon name="left" />
          </button>
          <label>
            <span className="sr-only">Tanggal laporan</span>
            <input type="date" value={date} required onChange={(e) => pick(e.target.value)} />
          </label>
          <button
            type="button"
            className="icon-button"
            aria-label="Hari berikutnya"
            disabled={date >= today()}
            onClick={() => pick(move(date || today(), 1))}
          >
            <Icon name="right" />
          </button>
        </div>
      </Head>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : report ? (
        <div className="stack report">
          <div className="report-grid">
            <Split
              title="Dana masuk"
              total={rupiah(report.gross)}
              empty="Belum ada pembayaran."
              parts={[
                { label: 'QRIS', value: report.qris, text: rupiah(report.qris), tone: 'basil' },
                { label: 'Transfer bank', value: report.bankTransfer, text: rupiah(report.bankTransfer), tone: 'ember' },
              ]}
            />
            <Split
              title="Pesanan"
              total={String(report.orders)}
              empty="Belum ada pesanan."
              parts={[
                { label: 'Selesai', value: report.completed, text: String(report.completed), tone: 'basil' },
                {
                  label: 'Berjalan',
                  value: report.orders - report.completed - report.cancelled,
                  text: String(report.orders - report.completed - report.cancelled),
                  tone: 'kraft',
                },
                { label: 'Dibatalkan', value: report.cancelled, text: String(report.cancelled), tone: 'ember' },
              ]}
            />
          </div>
          <ul className="alerts">
            <li>
              <Icon name="refund" />
              <span>Dana dikembalikan</span>
              <b>{rupiah(report.refunded)}</b>
            </li>
            <li>
              <Icon name="alert" />
              <span>Kasus terbuka</span>
              <b>{report.openCases}</b>
            </li>
          </ul>
        </div>
      ) : (
        <p role="status">{date ? 'Membaca laporan…' : 'Pilih tanggal.'}</p>
      )}
    </>
  )
}

import { useEffect, useState } from 'react'
import { request, requestKey, watchSession, type Access } from './access'
import { submit } from './Account'
import type { Output } from '../apps/api/src/access/contracts'
import { rupiah } from './order'

const states = {
  REQUESTED: 'Menunggu persetujuan pemilik',
  APPROVED: 'Sedang memeriksa transaksi',
  SUBMITTED: 'Menunggu konfirmasi Midtrans',
  MANUAL: 'Perlu bukti transfer manual',
  REVIEW: 'Periksa bersama Midtrans',
  CONFIRMED: 'Dana sudah dikembalikan',
}
const labels: Record<string, string> = {
  EXTERNAL_REFUND: 'Pengembalian langsung oleh penyedia',
  OVERPAYMENT: 'Kelebihan bayar',
  LATE_PAYMENT: 'Dana masuk setelah batas bayar atau pembatalan',
  ORDER_CANCELLED: 'Pesanan dibatalkan',
  UNCERTAIN_TIME: 'Waktu bayar belum pasti',
  MISMATCH: 'Data transaksi tidak cocok',
  IDENTITY_MISMATCH: 'Identitas transaksi berubah',
  SUSPICIOUS: 'Periksa keamanan transaksi',
  REVERSAL: 'Perubahan dana atau sengketa',
  SESSION_UNKNOWN: 'Sesi pembayaran belum pasti',
  UNKNOWN_REFERENCE: 'Nomor pesanan tidak dikenali',
  STATUS_UNAVAILABLE: 'Status belum tersedia',
  DEADLINE_UNKNOWN: 'Batas bayar lewat tanpa konfirmasi',
  REFUND_UNKNOWN: 'Hasil pengembalian belum pasti',
}
function Evidence() {
  return (
    <label>
      Nomor bukti
      <input
        name="evidence"
        required
        minLength={6}
        maxLength={100}
        autoComplete="off"
        placeholder="Contoh BARA-1234"
      />
      <small>Gunakan referensi bukti saja. Jangan tulis data pribadi.</small>
    </label>
  )
}
function CaseDecision({ awaitingCourier }: { awaitingCourier: boolean }) {
  const [reversed, setReversed] = useState(false)
  return (
    <>
      <label>
        Hasil pemeriksaan
        <select
          name="decision"
          required
          defaultValue=""
          onChange={(event) => setReversed(event.target.value === 'REVERSED')}
        >
          <option value="" disabled>
            Pilih tindakan
          </option>
          <option value="CHECKED">Selesai tanpa perubahan dana</option>
          <option value="RESTORE">Pulihkan setelah verifikasi</option>
          <option value="REVERSED">Tutup setelah pembalikan</option>
        </select>
      </label>
      {awaitingCourier && reversed && (
        <label>
          Hasil konfirmasi kurir
          <select name="handover" required defaultValue="">
            <option value="" disabled>
              Hubungi kurir dulu
            </option>
            <option value="DELIVERED">Sudah diserahkan</option>
            <option value="NOT_DELIVERED">Belum diserahkan</option>
          </select>
          <small>Hasil dicatat saat menutup pembalikan dana.</small>
        </label>
      )}
    </>
  )
}

export function Finance({ access }: { access: Access }) {
  const { session, busy } = access
  const owner = session?.actor.role === 'OWNER'
  const [open, setOpen] = useState(false)
  const [revision, reload] = useState(0)
  const [error, setError] = useState(false)
  const [data, setData] = useState<{ cases: Output<'paymentCases'>; refunds: Output<'refunds'> }>()
  useEffect(() => {
    if (!open) return
    let active = true
    const stop = watchSession(async () => {
      try {
        const [refunds, cases] = await Promise.all([
          request('refunds', undefined),
          request('paymentCases', undefined),
        ])
        if (active) {
          setData({ refunds, cases })
          setError(false)
        }
      } catch {
        if (active) {
          setData(undefined)
          setError(true)
        }
      }
    }, 15000)
    return () => {
      active = false
      stop()
    }
  }, [open, revision])
  const refresh = () => reload((v) => v + 1)
  return (
    <section className="access-list finance">
      <details
        onToggle={(e) => {
          if (e.target !== e.currentTarget) return
          setOpen(e.currentTarget.open)
          setData(undefined)
        }}
      >
        <summary>Pembayaran dan pengembalian</summary>
        {open && (
          <>
            <p>Midtrans Sandbox · Uang uji</p>
            {owner && <p>Konfirmasi identitas di bawah sebelum menyetujui atau mencatat bukti.</p>}
            <button className="back" disabled={busy} onClick={refresh}>
              Muat ulang transaksi
            </button>
            {error ? (
              <p role="alert">Data transaksi belum bisa dimuat.</p>
            ) : !data ? (
              <p role="status">Memeriksa pembayaran…</p>
            ) : (
              <>
                <h3>Pengembalian dana</h3>
                {!data.refunds.items.length && <p>Belum ada pengembalian.</p>}
                {data.refunds.items.map((r) => (
                  <div className="address-line" key={r.id}>
                    <strong>
                      {r.number} · {rupiah(r.amount)}
                    </strong>
                    <p>{labels[r.reason] ?? r.reason}</p>
                    <small>
                      {r.channel === 'qris' ? 'QRIS' : 'Transfer bank'} · {r.attemptId}
                    </small>
                    <p role="status">{states[r.state]}</p>
                    {owner && r.state === 'REQUESTED' && (
                      <button
                        className="back"
                        disabled={busy}
                        onClick={() =>
                          void access.run(async () => {
                            await request('approveRefund', undefined, session, r.id, undefined, requestKey())
                            refresh()
                          })
                        }
                      >
                        Setujui pengembalian penuh
                      </button>
                    )}
                    {owner && r.state === 'MANUAL' && (
                      <form
                        className="fields"
                        onSubmit={submit(access, async (fields) => {
                          await request(
                            'manualRefund',
                            { evidence: String(fields.get('evidence')) },
                            session,
                            r.id,
                            undefined,
                            requestKey(),
                          )
                          refresh()
                        })}
                      >
                        <Evidence />
                        <button className="button" disabled={busy}>
                          Konfirmasi transfer penuh
                        </button>
                      </form>
                    )}
                  </div>
                ))}
                <h3>Kasus yang perlu diperiksa</h3>
                {!data.cases.items.length && <p>Tidak ada kasus terbuka.</p>}
                {data.cases.items.map((c) => (
                  <details key={c.id} className="address-line">
                    <summary>
                      {c.reference} · {labels[c.kind] ?? c.kind}
                    </summary>
                    <small>{c.transactionId || 'ID transaksi belum tersedia'}</small>
                    {owner && (
                      <form
                        className="fields"
                        onSubmit={submit(access, async (fields) => {
                          const decision = fields.get('decision') as 'CHECKED' | 'RESTORE' | 'REVERSED'
                          await request(
                            'resolvePaymentCase',
                            {
                              decision,
                              evidence: String(fields.get('evidence')),
                              ...(c.awaitingCourier &&
                                decision === 'REVERSED' && {
                                  handover: fields.get('handover') as 'DELIVERED' | 'NOT_DELIVERED',
                                }),
                            },
                            session,
                            c.id,
                            undefined,
                            requestKey(),
                          )
                          refresh()
                        })}
                      >
                        <CaseDecision awaitingCourier={c.awaitingCourier} />
                        <Evidence />
                        <button className="button" disabled={busy}>
                          Simpan keputusan
                        </button>
                      </form>
                    )}
                  </details>
                ))}
                <h3>Lunas dan menunggu gerai</h3>
                {!data.refunds.eligible.length && <p>Tidak ada pesanan yang menunggu.</p>}
                {data.refunds.eligible.map((r) => (
                  <details key={r.attemptId} className="address-line">
                    <summary>
                      {r.number} · {rupiah(r.amount)}
                      <small>Batalkan dan ajukan pengembalian</small>
                    </summary>
                    <form
                      className="fields"
                      onSubmit={submit(access, async () => {
                        await request(
                          'requestRefund',
                          { attemptId: r.attemptId, reason: 'ORDER_CANCELLED' },
                          session,
                          r.orderId,
                          undefined,
                          requestKey(),
                        )
                        refresh()
                      })}
                    >
                      <p>
                        Pesanan langsung dibatalkan dan kuota dilepas. Pemilik harus menyetujui pengembalian
                        dana.
                      </p>
                      <label className="access-check">
                        <input type="checkbox" required />
                        Kembalikan seluruh pembayaran
                      </label>
                      <button className="button" disabled={busy}>
                        Ajukan pengembalian
                      </button>
                    </form>
                  </details>
                ))}
              </>
            )}
          </>
        )}
      </details>
    </section>
  )
}

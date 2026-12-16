import { useMenu } from './Menu'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Composition } from './Composition'
import { useCart } from './Cart'
import { Icon } from './Icons'
import { Button, Roll } from './motion'
import { custom, rupiah, type Recipe } from './order'

export function Builder() {
  const { bases, cheeses, choices, crustPrice, toppingLimit, unit, available } = useMenu()
  const [recipe, setRecipe] = useState<Recipe>({ base: 'tomato', cheese: 'normal', toppings: [] })
  const item = custom(recipe)
  const price = rupiah(unit(item))
  const { put } = useCart()
  const count = recipe.toppings.length
  return (
    <div className="shop wrap builder">
      <Link className="back" to="/#menu">
        <Icon name="arrow" className="rotate-180" size={18} /> Kembali ke menu
      </Link>
      <div className="build-grid">
        <div className="build-picture">
          <Composition recipe={recipe} />
        </div>
        <div className="build-choices">
          <p className="label">28 cm · mulai {rupiah(crustPrice)}</p>
          <h1 className="page-title">Bikin pizzamu</h1>
          {(['base', 'cheese'] as const).map((k) => (
            <fieldset key={k}>
              <legend>{k === 'base' ? 'Pilih dasar' : 'Pilih keju'}</legend>
              <div className="build-options">
                {(k === 'base' ? bases : cheeses).map((o) => (
                  <label key={o.id}>
                    <input
                      type="radio"
                      name={k}
                      disabled={!o.available}
                      checked={recipe[k] === o.id}
                      onChange={() => setRecipe({ ...recipe, [k]: o.id })}
                    />
                    <span>
                      {o.name}
                      {!o.available ? ' · Habis' : ''}
                      {o.price > 0 && <small>+{rupiah(o.price)}</small>}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <fieldset>
            <legend>
              Tambahan{' '}
              <span aria-live="polite">
                {count} dari {toppingLimit}
              </span>
            </legend>
            <div className="build-options toppings">
              {choices.map((t) => {
                const on = recipe.toppings.includes(t.id)
                return (
                  <label key={t.id}>
                    <input
                      type="checkbox"
                      value={t.id}
                      checked={on}
                      disabled={!on && (count === toppingLimit || !t.available)}
                      onChange={() =>
                        setRecipe({
                          ...recipe,
                          toppings: on
                            ? recipe.toppings.filter((id) => id !== t.id)
                            : [...recipe.toppings, t.id],
                        })
                      }
                    />
                    <span>
                      <img src={'/img/' + t.image + '.webp'} alt="" width="400" height="400" />
                      {t.name}
                      <small>{t.available ? '+' + rupiah(t.price) : 'Habis'}</small>
                    </span>
                  </label>
                )
              })}
            </div>
            <p className="desc" aria-live="polite">
              {count === toppingLimit
                ? 'Sudah empat. Lepas satu untuk mengganti.'
                : 'Pilih sampai empat bahan.'}
            </p>
          </fieldset>
          <div className="build-buy">
            <strong aria-live="polite" className="amount">
              <Roll value={price} />
            </strong>
            <Button data-recipe disabled={!available(item)} onClick={() => put(item)}>
              {available(item) ? 'Tambah ke keranjang' : 'Pilihan habis'} <Icon name="plus" size={17} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

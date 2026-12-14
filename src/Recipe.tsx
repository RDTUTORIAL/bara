import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Composition } from './Composition'
import { useCart } from './Cart'
import { Icon } from './Icons'
import { Button, Roll } from './motion'
import { bases, cheeses, choices, custom, crustPrice, rupiah, toppingLimit, unit, type Recipe } from './order'

export function Builder() {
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
                      checked={recipe[k] === o.id}
                      onChange={() => setRecipe({ ...recipe, [k]: o.id })}
                    />
                    <span>
                      {o.name}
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
                      disabled={!on && count === toppingLimit}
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
                      <small>+{rupiah(t.price)}</small>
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
            <Button data-recipe onClick={() => put(item)}>
              Tambah ke keranjang <Icon name="plus" size={17} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

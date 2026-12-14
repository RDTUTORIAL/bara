import { useReducedMotion } from './preference'
import { AnimatePresence, motion } from 'framer-motion'
import { out } from './motion'
import { selectedToppings, pizzaSrc, type Recipe, type Line } from './order'
import './recipe.css'

export function Thumbnail({ item }: { item: Line }) {
  return item.recipe ? (
    <Composition recipe={item.recipe} mini />
  ) : (
    <img width="256" height="256" alt="" src={pizzaSrc(item.slug, 'thumb')} />
  )
}

// Framer Motion drops the same individual ingredients on the full-size preview.
export function Composition({ recipe, mini = false }: { recipe: Recipe; mini?: boolean }) {
  const reduced = useReducedMotion()
  const animated = !mini && !reduced
  const layers = selectedToppings(recipe)
  const pieces = recipe.cheese === 'none' ? 0 : recipe.cheese === 'double' ? 16 : 9
  const bits = [
    { id: 'cheese', image: 'method-mozzarella', count: pieces },
    ...layers.map((t) => ({ ...t, count: 6 })),
  ]
  return (
    <div className={'recipe-pie' + (mini ? ' miniature' : '')} aria-hidden="true">
      <img src="/img/method-dough-base.webp" width="1600" height="1600" alt="" />
      {recipe.base === 'tomato' && (
        <motion.img
          className="recipe-sauce"
          initial={animated ? { scale: 0.1 } : false}
          animate={{ scale: 1 }}
          src="/img/method-sauce.webp"
          width="1600"
          height="1600"
          alt=""
        />
      )}
      <AnimatePresence initial={false}>
        {bits.flatMap(({ id, image, count }, layer) =>
          Array.from({ length: count }, (_, i) => {
            const angle = layer * 0.962 + i * 2.4
            const radius = 33 * Math.sqrt((i + 0.48) / count)
            const width = id === 'salami' ? 15 : id === 'chili' ? 7 : 12
            const style = {
              width: width + '%',
              left: 50 + radius * Math.cos(angle) - width / 2 + '%',
              top: 50 + radius * Math.sin(angle) - width / 2 + '%',
            }
            const src = '/img/' + image + '.webp'
            const key = id + i
            return mini ? (
              <img key={key} style={style} alt="" src={src} width="400" height="400" />
            ) : (
              <motion.img
                key={key}
                alt=""
                src={src}
                width="400"
                height="400"
                style={style}
                initial={animated ? { y: '-240%', opacity: 0, rotate: 35 } : { opacity: 0 }}
                animate={{ y: 0, opacity: 1, rotate: angle * 42 }}
                exit={{ opacity: 0 }}
                transition={{ ease: out, duration: animated ? 0.46 : 0.14, delay: animated ? i * 0.035 : 0 }}
              />
            )
          }),
        )}
      </AnimatePresence>
    </div>
  )
}

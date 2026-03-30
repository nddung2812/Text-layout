import { useEffect, useRef, useState, useCallback } from 'react'
import { AnimalRenderer } from './animal-canvas'
import cat from '../images/1.png'
import redPanda from '../images/2.png'
import capybara from '../images/3.png'
import './App.css'

const ANIMALS = [
  {
    id: 'ragdoll',
    name: 'Ragdoll Cat',
    image: cat,
    text:
      'The Ragdoll is one of the largest domestic cat breeds, with males routinely reaching between fifteen and twenty pounds at full maturity, giving them a genuinely substantial presence in any home. ' +
      'Named for their extraordinary habit of going completely limp when lifted, Ragdolls are celebrated for a calm and pliable temperament that stands apart from nearly every other cat breed in existence. ' +
      'Their appearance is defined by vivid blue eyes and a silky semi-long coat that comes in colourpoint, mitted, and bicolour patterns across colours including seal, blue, chocolate, lilac, flame, and cream. ' +
      'The breed was established in Riverside, California during the 1960s by Ann Baker, who selectively crossed cats with unusually docile dispositions until she had fixed a consistent and affectionate line.',
  },
  {
    id: 'redpanda',
    name: 'Red Panda',
    image: redPanda,
    text:
      'The red panda is a small arboreal mammal native to the eastern Himalayas and southwestern China, where it inhabits cool temperate forests at elevations between 2,200 and 4,800 metres above sea level. ' +
      'Despite sharing a name and a marked taste for bamboo with the giant panda, the red panda belongs to its own distinct family, Ailuridae, and is more closely related to raccoons and weasels than to bears. ' +
      'Its dense rusty-red fur and dark underparts provide effective camouflage among the reddish-brown moss and pale lichen that coat the branches of its mountain forest habitat throughout the year. ' +
      'Red pandas are solitary and largely crepuscular, spending the warmer daylight hours resting motionless in the canopy in order to conserve energy in a climate that can drop well below freezing.',
  },
  {
    id: 'capybara',
    name: 'Capybara',
    image: capybara,
    text:
      "The capybara holds the title of the world's largest rodent, with adults typically weighing between 35 and 66 kilograms and measuring up to 134 centimetres in length from nose to rump. " +
      'Native to every major habitat zone in South America east of the Andes, capybaras are semiaquatic animals that live in close proximity to rivers, lakes, ponds, and seasonally flooded grasslands. ' +
      'They are intensely social creatures, forming stable groups of ten to thirty individuals that spend their days grazing together on grasses and aquatic plants at the water\'s edge. ' +
      "Capybaras communicate through a rich vocabulary of sounds — purrs, barks, whistles, clicks, and tooth-chattering — each carrying a distinct social or alarm meaning within the group.",
  },
]

function AnimalSection({ animal }: { animal: (typeof ANIMALS)[0] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<AnimalRenderer | null>(null)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!canvasRef.current) return
    const r = new AnimalRenderer(canvasRef.current, animal.text, animal.image)
    r.init()
    rendererRef.current = r
    return () => r.destroy()
  }, [animal])

  const toggle = useCallback(async () => {
    const r = rendererRef.current
    if (!r || loading) return
    const next = !open
    setOpen(next)
    if (next) {
      setLoading(true)
      await r.open()
      setLoading(false)
    } else {
      r.close()
    }
  }, [open, loading])

  return (
    <section>
      <h2>
        <button className={`hyperlink${open ? ' active' : ''}`} onClick={toggle}>
          {animal.name}
          {loading && <span className="dot" />}
        </button>
      </h2>
      <canvas ref={canvasRef} />
    </section>
  )
}

export default function App() {
  return (
    <main>
      {ANIMALS.map(a => (
        <AnimalSection key={a.id} animal={a} />
      ))}
    </main>
  )
}

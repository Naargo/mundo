// Spots a learner tapped on a number line or a graph, waiting in the box as
// chips until they send. A bare send is an answer; anything typed with it is
// a question about those spots. The tutor reads which, so the app never has
// to: the message is the widget's marker with the spots in stars (lib/plot.ts),
// then what they typed.
//
// The spots belong to one picture at a time: tapping a spot on another
// picture starts over there.

export interface Spot {
  enc: string // as written in the marker: (1, -1), A: (1, 3), 3/4
  show?: string // what the chip and the label say; none when the value stays hidden
  x: number // where it is, to find it again under a tap
  y: number
  point?: boolean // one of the tutor's points, which has its own label already
}

interface Picked {
  id: string // the message and the widget in it
  encode: (encs: string[]) => string
  spots: Spot[]
}

class Spots {
  cur = $state<Picked | null>(null)

  on(id: string): Spot[] {
    return this.cur?.id === id ? this.cur.spots : []
  }

  // A tap on a spot already picked takes it off; anywhere else adds one.
  toggle(id: string, encode: Picked['encode'], spot: Spot, same: (a: Spot) => boolean) {
    if (this.cur?.id !== id) this.cur = { id, encode, spots: [] }
    const i = this.cur.spots.findIndex(same)
    if (i >= 0) this.cur.spots.splice(i, 1)
    else this.cur.spots.push(spot)
    if (!this.cur.spots.length) this.cur = null
  }

  remove(i: number) {
    this.cur?.spots.splice(i, 1)
    if (!this.cur?.spots.length) this.cur = null
  }

  // A spot whose value stays hidden is numbered instead.
  chips(): string[] {
    return this.cur?.spots.map((s, i) => s.show ?? `Point ${i + 1}`) ?? []
  }

  // The marker line for the message, or nothing.
  text(): string {
    return this.cur?.spots.length ? this.cur.encode(this.cur.spots.map((s) => s.enc)) : ''
  }

  clear() {
    this.cur = null
  }
}

export const picked = new Spots()

export const samples = [
  {
    title: 'The Last Lighthouse',
    genre: 'Short story',
    duration: '2 min',
    body: `At seven each evening, the last lighthouse on the coast turned its face toward the hills.

The shipping office had sent three engineers to correct it. The first changed the brass bearings. The second replaced the clock. The third spent a week drinking tea with the keeper, then went home and wrote on his form that the mechanism was in excellent order.

On the first Thursday of June, it became my problem.

I came up the path with a new motor in a wooden crate. The keeper, a small woman in a yellow coat, met me at the door and took the lighter end. We climbed a hundred and sixty steps in silence. At the top she set the crate down beside an old kitchen chair.

“Sit,” she said. “You can do the work when the light comes round.”

The great lens was still. Every piece of glass held a tiny upside-down version of the harbour. I counted twelve fishing boats, a little red ferry and, in the twelfth reflection, a boy on a bicycle coming home along the sea wall.

## Seven o’clock

The first turn was so quiet that I felt it through the soles of my shoes before I saw it. A wide bar of gold crossed the water. It climbed the white houses, swept the road and came to rest on a fold in the hills.

“Now look there,” the keeper said.

A square of light appeared in the trees. Another followed, and another. Soon there were twenty or thirty of them, some high up, some near the ground. They blinked in no particular order.

“The old school,” she said. “It’s a children’s hospital now. They use pocket mirrors. On a good night you can see them all the way from the ferry.”

The motor in its wooden crate was a very good motor. It had cost the shipping office a great deal of money. It could hold a light to within a tenth of a degree in a winter gale.

I took a spanner out of my bag and tightened a loose bolt on the kitchen chair.

On the ferry home I found a small round mirror in the pocket of my coat. I held it up to the last of the sun, and from somewhere in the hills a stranger answered.`,
  },
  {
    title: 'A Walk in the Woods',
    genre: 'Nature essay',
    duration: '2 min',
    body: `There is a stretch of path behind the house where the trees grow so close together that you can hear the rain arrive before a single drop reaches you. First there is a small applause somewhere above your head. Then the leaves begin to tip their little cups into one another.

On a wet morning in July I went out there with a pencil and an empty notebook. I had decided to learn the names of the trees.

I knew the neem by its narrow leaves and the tamarind by the brown shells underfoot. After that my knowledge gave out. I drew a leaf instead. It took most of a page and considerably more time than I had expected.

## A second look

The two sides of the leaf were different. One had grown a little faster, making the central vein curve to the left. A beetle had eaten a tidy window near the point. There were hairs on the stem so fine that they appeared only when I turned it toward the sun.

While I was drawing, a tailorbird came down to the bushes. It took a pale thread of fibre from a broken branch and flew off. A minute later it came back for another. By the time I finished the leaf I knew the route it took between the two trees and the exact twig on which it would pause.

I walked home by the same path. The rain had stopped. Water was still arriving on the ground in large, deliberate drops.

At my desk that evening I opened the notebook. In the space I had left for the name, I wrote the date, the time, and a small set of directions for finding the tree again.`,
  },
  {
    title: 'The Night Train',
    genre: 'Travel story',
    duration: '2 min',
    body: `The first thing my grandmother packed for a railway journey was a stainless steel box with three compartments. In the bottom went lemon rice. In the middle went curd rice. The top she always left empty.

“There will be something on the way,” she said.

For the first hour out of Hyderabad the windows were full of lit kitchens, washing lines, and the backs of buildings I had only ever seen from the front. Then the city ended quite suddenly and my own face appeared in the glass.

Across the aisle a man was trying to teach his daughter to whistle. She had mastered the serious expression that came before the whistle. The sound itself was still some way off.

## A stop before dawn

At a little station with a blue bench, the train stopped long enough for the tea seller to make a fresh pot. My grandmother asked him what was good here. He considered the question carefully.

“Guavas,” he said, pointing to a woman at the far end of the platform.

She came back with four, green on the outside and the colour of a sunset inside. She cut them into quarters with the small knife she carried in a folded handkerchief. The top compartment was exactly the right size.

We passed the box around. The man across the aisle contributed a paper packet of salt and chilli. Someone in the next bay produced a newspaper to catch the seeds.

By the time the sun rose we had crossed a wide river, eaten every piece of fruit, and learnt the names of all six people in our compartment.

Just before the next station a clear, high note rose above the rhythm of the wheels. The little girl looked as astonished as the rest of us. Then she did it again.`,
  },
];

export function sampleFile(index: number) {
  const story = samples[index];
  return new File(['# ' + story.title + '\n\n' + story.body], story.title + '.md', { type: 'text/markdown' });
}

export const comics = [
  {
    title: 'Tide Call',
    slug: 'tide-call',
    genre: 'Sea adventure',
    alt: 'A sailor asks for a light and a school of glowing fish guides the fleet home.',
  },
  {
    title: 'Moon Run',
    slug: 'moon-run',
    genre: 'Ninja courier',
    alt: 'A rooftop courier races across the village to share warm dumplings with a family of cats.',
  },
  {
    title: 'Sun Fist',
    slug: 'sun-fist',
    genre: 'Martial arts',
    alt: 'A martial artist learns to direct her power around a delicate dandelion.',
  },
];
export async function comicFile(item: (typeof comics)[number], signal?: AbortSignal) {
  const response = await fetch('/reader/' + item.slug + '-v2.cbz', { signal });
  if (!response.ok) throw Error('Comic unavailable');
  return new File([await response.blob()], item.title + '.cbz', { type: 'application/vnd.comicbook+zip' });
}

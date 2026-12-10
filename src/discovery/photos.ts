// Real photos for the Discovery Museum.
//
// Every photo here is public domain (US government work, an expired copyright, or a CC0
// public-domain dedication). They are copied into the app at build time and never
// fetched from outside: the tablets only load them from the home server like every
// other file. Credits are shown as plain text (no links) on the photo page.
//
// A photo is only shown if its file is in ./photos/. To add one, drop a resized JPEG
// (about 800 px, metadata stripped) into ./photos/ and add its entry below.

export interface Photo {
  /** The file name in ./photos/. */
  file: string;
  /** Built URL (filled in from the bundle). */
  src: string;
  /** What the picture shows, for screen readers. */
  alt: string;
  /** Ebony's caption: one or two short sentences. */
  caption: string;
  /** Ezra's caption: 12 words or fewer. */
  young: string;
  /** Who took it, as plain text. */
  credit: string;
  /** "Public domain" or "CC0 public domain dedication". */
  licence: string;
  /** Where the copy came from (for the grown-ups' notes, not shown to children). */
  from: string;
}

type Entry = Omit<Photo, 'src'>;

const PD = 'Public domain';
const CC0 = 'CC0 public domain dedication';
const COMMONS = 'Wikimedia Commons';

/** Every photo we know about, by exhibit. Missing files are skipped. */
export const PHOTO_LIST: Record<string, Entry[]> = {
  tigers: [
    { file: 'tiger.jpg', alt: 'A tiger standing on a log in long grass', caption: 'A tiger in the grass. Each tiger has its own pattern of stripes.', young: 'A real tiger! Look at all its stripes.', credit: 'John and Karen Hollingsworth, US Fish and Wildlife Service', licence: PD, from: `${COMMONS}: Panthera tigris tigris.jpg` },
    { file: 'tiger-cub.jpg', alt: 'A keeper feeding a tiger cub milk from a bottle', caption: 'A rescued tiger cub being fed milk at a wildlife park. Cubs drink their mother\'s milk when they are tiny.', young: 'A baby tiger is called a cub.', credit: 'US Fish and Wildlife Service', licence: PD, from: `${COMMONS}: Rescued tiger cub Moka at San Diego Zoo Safari Park.jpg` },
  ],
  sunflowers: [
    { file: 'sunflower-field.jpg', alt: 'A huge field full of yellow sunflowers under a blue sky', caption: 'A field of sunflowers. Farmers grow them for their seeds and oil.', young: 'A whole field of sunflowers!', credit: 'Bruce Fritz, US Department of Agriculture', licence: PD, from: `${COMMONS}: Sunflowers helianthus annuus.jpg` },
    { file: 'sunflower-close.jpg', alt: 'A close-up of one sunflower head', caption: 'Up close, you can see hundreds of tiny florets in the middle. Each one can become a seed.', young: 'The middle is full of tiny seeds.', credit: 'US Fish and Wildlife Service, Midwest Region', licence: PD, from: `${COMMONS}: Common sunflower (54795945855).jpg` },
    { file: 'sunflower-bee.jpg', alt: 'Sunflowers in a sunny field', caption: 'Bees visit sunflowers to collect nectar and pollen.', young: 'Bees love sunflowers!', credit: 'Preston Keres, US Department of Agriculture', licence: PD, from: `${COMMONS}: 20170716-PJK-Sunflowers-0005TONED (35128728864).jpg` },
  ],
  octopuses: [
    { file: 'octopus.jpg', alt: 'A common octopus among rocks, its arms curled and suckers showing', caption: 'A common octopus among the rocks. Look at the round suckers under its arms.', young: 'A real octopus! Can you see its suckers?', credit: 'US National Marine Sanctuaries', licence: PD, from: `${COMMONS}: GRNMS - Octopus Vulgaris (27229369384).jpg` },
    { file: 'octopus-eyes.jpg', alt: 'An octopus squeezed into a gap in the rocks, one big eye showing', caption: 'An octopus hiding in a gap in the rocks. With no bones, it can squeeze into tiny spaces.', young: 'This octopus is hiding in the rocks.', credit: 'David Burdick, NOAA', licence: PD, from: `${COMMONS}: Octopus on Guam showing eyes and outflow siphons (reef111253982).jpg` },
  ],
  hamsters: [
    { file: 'hamster.jpg', alt: 'A pet hamster sitting on a blanket', caption: 'A pet hamster. Its whiskers help it feel its way in the dark.', young: 'A real hamster. Look at its whiskers!', credit: 'Tb240904', licence: PD, from: `${COMMONS}: Sparky (Hamster) 1.JPG` },
    { file: 'hamster-golden.jpg', alt: 'A golden hamster', caption: 'A golden hamster, also called a Syrian hamster.', young: 'This is a golden hamster.', credit: 'Firelord', licence: PD, from: `${COMMONS}: Mesocricetus auratus (golden).jpg` },
  ],
  monkeys: [
    { file: 'monkey-spider.jpg', alt: 'A spider monkey in a tree', caption: 'A spider monkey. It can hold on to branches with its tail.', young: 'This monkey can hold on with its tail!', credit: 'Thomas Hirsch', licence: CC0, from: `${COMMONS}: Ateles geoffroyi 210986461.jpg` },
    { file: 'monkey-capuchin.jpg', alt: 'A capuchin monkey on a branch', caption: 'A capuchin monkey. Capuchins live in groups in the forests of South America.', young: 'A capuchin monkey in a tree.', credit: 'Christophe Chauvin', licence: PD, from: `${COMMONS}: Cebus olivaceus.jpg` },
  ],
  moon: [
    { file: 'moon-full.jpeg', alt: 'The full Moon, grey with dark patches', caption: 'The full Moon. The dark patches are flat plains of old lava.', young: 'The full Moon, round and bright.', credit: 'NASA, JPL and USGS', licence: PD, from: `${COMMONS}: Full moon.jpeg` },
    { file: 'moon-bootprint.jpg', alt: 'A boot print in grey Moon dust', caption: 'A boot print left on the Moon in 1969. With no wind or rain, prints like this can last a very long time.', young: 'A real footprint on the Moon!', credit: 'NASA, Buzz Aldrin', licence: PD, from: `${COMMONS}: Apollo 11 bootprint.jpg` },
    { file: 'moon-earthrise.jpg', alt: 'The Earth rising over the grey edge of the Moon', caption: 'Earth seen from near the Moon in 1968, rising over the Moon\'s edge.', young: 'Our Earth, seen from the Moon.', credit: 'NASA, Bill Anders', licence: PD, from: `${COMMONS}: NASA-Apollo8-Dec24-Earthrise.jpg` },
  ],
  planets: [
    { file: 'saturn.jpg', alt: 'Saturn and its wide rings in black space', caption: 'Saturn, photographed by the Cassini spacecraft. Its rings are made of ice and rock.', young: 'Saturn and its rings, from a spacecraft.', credit: 'NASA, JPL and Space Science Institute', licence: PD, from: 'NASA Photojournal PIA06193' },
    { file: 'jupiter.jpg', alt: 'Close-up of Jupiter\'s orange and white stripes and the Great Red Spot', caption: 'Jupiter\'s Great Red Spot is a giant storm, bigger than the whole Earth.', young: 'Jupiter has a giant storm on it.', credit: 'NASA and JPL', licence: PD, from: 'NASA Photojournal PIA01370' },
    { file: 'earth.jpg', alt: 'The whole Earth, blue sea and white clouds', caption: 'Our planet, Earth, photographed from space in 1972.', young: 'Our Earth, from space.', credit: 'NASA, Apollo 17 crew', licence: PD, from: `${COMMONS}: The Earth seen from Apollo 17.jpg` },
  ],
};

const FILES = import.meta.glob('./photos/*.{jpg,jpeg}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** The photos for an exhibit whose files are in the app (may be none). */
export function photosFor(packId: string): Photo[] {
  return (PHOTO_LIST[packId] ?? []).flatMap((e) => {
    const src = FILES[`./photos/${e.file}`];
    return src ? [{ ...e, src }] : [];
  });
}

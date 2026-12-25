"""Comet Couriers' little pictures: who is talking, what is carried and what is earned, all taken of the same toys
that fly in the game. The game puts them in its cards and speech bubbles (src/games/comet/pics.ts)."""
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
import sprite_render as sr  # noqa: E402

folk, cargo, lanes, worlds = (sr.load(f'../{f}.py') for f in ('folk', 'cargo', 'lanes', 'worlds'))
Q, F = 'three_quarter', 'front'
# name: (how it is made, angle, height of the middle of the picture, how much of the world it shows)
PICS = {
    'nova': (folk.nova, F, 0.1, 1.8), 'gran': (folk.gran, F, 1.56, 1.5),
    'glint': (lambda m: folk.bird(m, True), F, 0.62, 1.25), 'magpie': (lambda m: folk.bird(m, False), F, 0.55, 1.25),
    'zipzap': (lambda m: folk.alien(m, False), F, 1.0, 2.0),
    'owl': (lambda m: folk.owl(m, 'wood'), F, 0.7, 1.5), 'penguin': (folk.penguin, F, 0.72, 1.3), 'whale': (folk.whale, Q, -0.2, 6.0), 'bus': (lanes.space_bus, Q, 0.1, 7.2),
    **{f'parcel_{k}': (lambda m, k=k: cargo.parcel(m, k), Q, 0.48, 1.6) for k in cargo.PARCELS},
    **{f'crate_{k}': (lambda m, k=k: cargo.crate(m, k), Q, 0.08, 1.95) for k in cargo.CRATES},
    'nest': (lanes.nest, Q, 4.2, 25), 'token': (lanes.token, F, 0, 0.92), 'stamp': (lanes.stamp, F, 0, 1.12),
    'world_jellybean': (worlds.jellybean, 'front_high', 2.6, 42), 'world_hootle': (worlds.hootle, 'front_high', 4.2, 39), 'world_fizz': (worlds.fizz, 'front_high', 3, 45),
}

sr.group('pics', cropped=True)
for name, (build, angle, middle, size) in PICS.items():
    m = sr.model(name, build)
    sr.setup_sprite_scene(176, size, size, angle=angle, origin=(0.5, 0.5 - middle / size))
    sr.render_still(m, 'pic')
sr.finish()

"""Q-09 The cards of a story Quest, like cards from a board game: cream, with an oak edge. No words: the game writes them.

    npm run sprites -- homework --only quest_cards

The game stretches a card between its corners (`border-image`), so each is a flat picture with CORNER dots of
corner on every side, and nothing in its middle. The crayon tick of a finished step is a picture of its own."""
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprite_render as sr  # noqa: E402
from _bits import tube  # noqa: E402
from _machines import soft  # noqa: E402


def card(w, h, face, edge='oak', under='wood'):
    def build(m):
        soft(m, w, h, 0.1, (0, 0, 0), under, r=0.42)
        soft(m, w - 0.06, h - 0.06, 0.12, (0, 0.0, 0.03), edge, r=0.39, mat='toy')
        soft(m, w - 0.32, h - 0.32, 0.05, (0, 0, 0.1), face, r=0.27, mat='matte')
    return build


def tick(m):
    """Two strokes of a wax crayon."""
    pts = [(-0.62, 0.02, 0), (-0.42, -0.18, 0), (-0.2, -0.46, 0), (0.0, -0.2, 0), (0.24, 0.16, 0), (0.62, 0.6, 0)]
    fine = []
    for (a, b, _), (c, d, _) in zip(pts, pts[1:]):
        fine += [(a + (c - a) * k / 5, b + (d - b) * k / 5, 0) for k in range(5)]
    tube(m, [*fine, pts[-1]], 0.13, 'green', 'matte', seg=16)
    tube(m, [(x + 0.03, y + 0.03, 0.09) for x, y, _ in fine[2:-1]], 0.055, 'grass', 'matte', seg=10)


if __name__ == '__main__':
    sr.group('quest_cards')
    for name, w, h, face, edge in (('story', 9, 3, 'cream', 'oak'), ('wait', 3, 2, 'cream', 'oak'), ('now', 3, 2, 'butter', 'yellow'), ('done', 3, 2, 'cream', 'oak')):
        m = sr.model('card', card(w, h, face, edge, 'orange' if name == 'now' else 'wood'))
        sr.setup_sprite_scene(w * 100, w, h, angle='side', origin=(0.5, 0.5), outline=False)
        sr.render_still(m, name)
    m = sr.model('card', tick)
    sr.setup_sprite_scene(128, 1.7, 1.5, angle='side', origin=(0.5, 0.47), outline=False)
    sr.render_still(m, 'tick')
    sr.finish()

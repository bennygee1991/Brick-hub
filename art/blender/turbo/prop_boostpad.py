"""K05 Boost pad: a flat teal pad with three raised white arrows pointing the way (+z)."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
from _bits import soften  # noqa: E402

FLAT = (math.pi / 2, 0, 0)   # an outline of (across, forward) points, laid on the ground


def build(m):
    def pad(w, d, r):
        return soften([(-w / 2, -d / 2, r), (w / 2, -d / 2, r), (w / 2, d / 2, r), (-w / 2, d / 2, r)], m.d(3, 1))
    m.prism(pad(3.0, 4.0, 0.5), 0.04, (0, 0.02, 0), "teal", rot=FLAT, bevel=0.015, segs=1)
    with m.node("chevrons", (0, 0.04, 0)):
        for i in range(3):
            z = -1.28 + i * 1.05
            m.prism([(-1.0, z), (-1.0, z + 0.42), (0, z + 1.12), (1.0, z + 0.42), (1.0, z), (0, z + 0.7)], 0.04, (0, 0.055, 0), "white", mat="shiny", rot=FLAT, bevel=0.012, segs=1)


tb.run(build, "prop_boostpad", budget=400)

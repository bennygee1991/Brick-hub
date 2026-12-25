"""The tray a world stands in."""
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402

LONG = 65.2


def tray(m):
    m.box(LONG, 1.2, 2.4, (0, -0.6, 0), 'slate', bevel=0.22, grid=16)
    m.box(LONG - 0.7, 0.16, 0.12, (0, -0.17, 1.2), 'steel', bevel=0.05, grid=16)
    m.box(LONG - 0.7, 0.16, 0.12, (0, -1.0, 1.2), 'steel', bevel=0.05, grid=16)
    for i in range(m.d(32, 0)):
        m.cyl(0.17, 0.17, 0.12, (-31 + i * 2, -0.585, 1.25), 'steel', seg=10, rot=(1.5708, 0, 0), bevel=0)


tb.run(tray, 'tray', budget=2000)

"""A wooden planter full of flowers. Prop."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    m.planter(0, 0, 1.2, 'wood')


tb.run(build, 'planter')

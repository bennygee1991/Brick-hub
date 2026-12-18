"""A park bench (wooden slats on navy legs). Prop."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    m.bench(0, 0, 0.0, 'wood', 'navy', w=1.6)


tb.run(build, 'bench')

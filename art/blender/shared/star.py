"""X-02 The star: chunky and round-tipped, yellow with an orange edge. Every results screen."""
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m, detail=None):
    with m.node('star'):
        m.star(0.3, 0.15, detail=detail)


if __name__ == '__main__':
    tb.run(build, 'star', budget=400)

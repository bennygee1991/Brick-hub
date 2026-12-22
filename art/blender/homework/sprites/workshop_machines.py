"""T-05 to T-08 The workshop's eight machines, awake (packer_open) and asleep (packer_locked)."""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _machines as w  # noqa: E402

w.sr.group('workshop_machines')
for name, build in w.MACHINES.items():
    w.pictures(name, build, lambda b: w.sr.render_still(b, 'open'))
    w.pictures(name, w.asleep(build), lambda b: w.sr.render_still(b, 'locked'))
w.sr.finish()

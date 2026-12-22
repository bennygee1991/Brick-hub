"""T-05 to T-08 The workshop's eight machines at work, four frames each (packer_work). In a picture of
their own, so they are only fetched when a machine is busy."""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _machines as w  # noqa: E402

w.sr.group('workshop_machines_work')
for name, build in w.MACHINES.items():
    w.pictures(name, build, lambda b, name=name: w.sr.render_actions(b, {'work': w.sr.pose(4, w.WORK[name], fps=8)}))
w.sr.finish()

"""The view behind the meadow."""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _backs  # noqa: E402

_backs.pictures("meadow")

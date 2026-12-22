"""T-03 The finished robot moving about: every day, and at work."""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _robot as robot  # noqa: E402

robot.films({'workshop_robot_everyday': {'idle': (10, 8, True), 'wave': (10, 10, True), 'happy_shake': (10, 14, True), 'spin': (10, 12, True)},
             'workshop_robot_work': {'roll': (6, 10, True), 'carry_crate': (6, 10, True), 'climb': (8, 8, True)}})

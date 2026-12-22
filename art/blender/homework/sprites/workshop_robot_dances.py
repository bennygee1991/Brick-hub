"""T-03 The finished robot's six dances: side shuffle, arm wave, spring bounce, spin and pose, robot arms, jet-pack hop."""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _robot as robot  # noqa: E402

robot.films({'workshop_robot_dance_a': {'dance_1': (10, 12, True), 'dance_2': (10, 12, True), 'dance_3': (10, 14, True)},
             'workshop_robot_dance_b': {'dance_4': (12, 12, False), 'dance_5': (8, 8, True), 'dance_6': (10, 12, False)}})

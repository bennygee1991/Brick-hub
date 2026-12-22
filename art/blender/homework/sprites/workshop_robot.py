"""T-03 The robot kit: every part by itself, a cream paper template of each, the paints, the hats, and the
faces for its screen. The parts share one frame, so laid on top of each other in order they make the robot."""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _robot as robot  # noqa: E402
import sprite_render as sr  # noqa: E402

NODES = [n for p in robot.PARTS.values() for n in p]


def only(m, *nodes):
    for n in m.part:
        if n != 'all':
            sr.show(m, n, n in nodes)


def kit(name, prefix, parts, **how):
    m = sr.model(name, lambda m: robot.build(m, **how))
    sr.points(m, robot.POINTS)
    sr.setup_sprite_scene(480, 2.4, 2.6, angle='front_high', origin=(0.5, 0.08))
    robot.still(m)
    for p in parts:
        only(m, *robot.PARTS[p])
        sr.render_still(m, f'{prefix}{p}')
    return m


sr.group('workshop_robot')
m = kit('robot', '', robot.PARTS)
for h in robot.HATS:
    only(m, f'hat_{h}')
    sr.render_still(m, f'hat_{h}')
kit('robot', 'template_', robot.PARTS, paper=True)
sr.finish()

sr.group('workshop_robot_paints')
for c in robot.PAINTS[1:]:
    # Blue arms would be lost on a blue body, so there they are orange
    kit('robot', f'{c}_', ('body',), paint=c)
for c in robot.PAINTS:
    if c != 'blue':
        kit('robot', f'{c}_', ('arms',), arms=c)
sr.finish()

sr.group('workshop_robot_faces')
for n, draw in robot.FACES.items():
    m = sr.model('face', draw)
    sr.setup_sprite_scene(160, 1, 0.56, angle='front', origin=(0.5, 0.5), outline=False)
    sr.render_still(m, n)
sr.finish()

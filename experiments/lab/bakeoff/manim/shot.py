"""Bake-off shot in Manim: 420 easy minutes become the heart-rate line, and the line moves with training.
manim render -r 1080,1920 --fps 30 shot.py Shot"""
import numpy as np
from manim import *

config.frame_width = 10.8
config.frame_height = 19.2
config.background_color = "#161E25"
TEAL_, CORAL_, CHALK_, LINE_, MIST_ = "#4CB5BA", "#F0663B", "#F2F5F8", "#4F5960", "#BAC3C9"
LEFT_, BASE, W, H = -4.0, -4.6, 7.6, 7.0
N = 420


def curve(u, shift):
    """Heart rate against pace: rises with pace, and sits lower once trained."""
    return BASE + H * (0.22 + 0.62 * u - 0.17 * shift + 0.06 * u * u)


class Shot(Scene):
    def construct(self):
        title = Text("Every dot is one easy minute.", font="Sora Lab Light", font_size=44, color=CHALK_).move_to([0, 6.4, 0])
        dots = VGroup(*[Dot([-3.9 + (i % 28) * 0.29, 4.0 - (i // 28) * 0.29, 0], radius=0.07, color=TEAL_) for i in range(N)])
        self.play(LaggedStart(*[FadeIn(d, shift=DOWN * 0.6) for d in dots], lag_ratio=0.002), FadeIn(title), run_time=1.4)
        shift = ValueTracker(0)
        rng = np.random.default_rng(4)
        us, off = np.linspace(0, 1, N), rng.normal(0, 0.16, N)
        axes = VGroup(Line([LEFT_, BASE, 0], [LEFT_ + W, BASE, 0]), Line([LEFT_, BASE, 0], [LEFT_, BASE + H, 0])).set_stroke(LINE_, 3)
        names = VGroup(
            Text("Pace", font="Sora Lab Light", font_size=32, color=MIST_).move_to([LEFT_ + W - 0.5, BASE - 0.5, 0]),
            Text("Heart rate", font="Sora Lab Light", font_size=32, color=MIST_).move_to([LEFT_ + 1.0, BASE + H + 0.4, 0]),
        )
        order = rng.permutation(N)
        self.play(
            LaggedStart(*[dots[int(k)].animate(path_arc=0.8).move_to([LEFT_ + W * us[i], curve(us[i], 0) + off[i], 0]) for i, k in enumerate(order)], lag_ratio=0.0015),
            Create(axes), FadeIn(names), run_time=1.6,
        )
        for i, k in enumerate(order):
            dots[int(k)].add_updater(lambda d, i=i: d.move_to([LEFT_ + W * us[i], curve(us[i], shift.get_value()) + off[i], 0]))
        level = DashedLine([LEFT_, curve(0.5, 0), 0], [LEFT_ + W, curve(0.5, 0), 0], color=CORAL_)
        self.play(Create(level), run_time=0.4)
        self.play(shift.animate.set_value(1), run_time=1.6)

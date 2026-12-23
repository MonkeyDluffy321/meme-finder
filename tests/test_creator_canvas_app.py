from unittest import TestCase
from unittest.mock import patch

import streamlit as st

import test_creator_app as creator_tests
import test_image_layers_app as layer_tests
from utils import creator_component


class CanvasIntegrationTests(TestCase):
    app = creator_tests.CreatorAppTests.app
    add = layer_tests.ImageLayerAppTests.add
    key = layer_tests.ImageLayerAppTests.key

    def setUp(self):
        creator_tests.CreatorAppTests.setUp(self)
        self.event = {}

        def mount(*, key, data, on_drag_change):
            self.scene = data

            def release():
                st.session_state[key] = {"drag": self.event}
                on_drag_change()

            st.button("Test pointer release", key="test_release", on_click=release)

        patch.object(creator_component, "component", return_value=mount).start()
        patch.object(creator_component, "_url", side_effect=lambda content, slot: "/" + slot).start()

    def edit(self, app, kind, operation, **changes):
        editor = app.session_state["creator_canvas_editor"]
        self.event = dict(operation=operation, kind=kind, id=1,
                          draft_token=editor.draft_token, expected_revision=editor.draft.revision,
                          sequence=editor.last_sequence + 1)
        self.event.update(changes)
        app.button(key="test_release").click().run()
        self.assertFalse(app.exception)

    def drag(self, app, kind, x, y, **changes):
        self.edit(app, kind, "drag", x=x, y=y, **changes)

    def test_order_controls_scene_history_and_export(self):
        app = self.app()
        self.add(app)
        for direction in ("forward", "backward"):
            self.assertTrue(app.button(key=self.key(app, direction)).disabled)
        self.add(app, "green")
        app.toggle(key="creator_canvas_mode").set_value(True).run()
        original = self.download.call_args.kwargs["data"]
        token = self.scene["token"]
        history = app.session_state["creator_history"]
        depth = len(history.past)
        for action, order, entries in ((self.key(app, "forward"), [2, 1], 1),
                                       ("creator_undo", [1, 2], 0),
                                       ("creator_redo", [2, 1], 1),
                                       (self.key(app, "backward"), [1, 2], 2)):
            app.button(key=self.key(app, "pick", 1)).click().run()
            app.button(key=action).click().run()
            self.assertFalse(app.exception)
            self.assertEqual(self.scene["token"], token)
            self.assertEqual([(o["kind"], o["id"]) for o in self.scene["objects"]],
                             [("image", i) for i in order] + [("caption", 1)])
            for direction, layer_id in (("forward", order[-1]), ("backward", order[0])):
                app.button(key=self.key(app, "pick", layer_id)).click().run()
                self.assertTrue(app.button(key=self.key(app, direction, layer_id)).disabled)
            self.assertEqual(len(history.past), depth + entries)
            self.assertEqual(self.download.call_args.kwargs["data"] == original, order == [1, 2])

    def test_canvas_selection_switches_shared_panel_without_editing(self):
        app = self.app()
        self.add(app)
        self.add(app, "green")
        app.toggle(key="creator_canvas_mode").set_value(True).run()
        draft = app.session_state["creator_draft"]
        depth = len(app.session_state["creator_history"].past)
        self.edit(app, "image", "select", id=1)
        self.assertEqual(self.scene["panelImage"], 1)
        self.assertEqual([w.key for w in app.number_input if w.key.endswith("_x_number")],
                         [self.key(app, "x_number", 1)])
        self.assertEqual(app.session_state["creator_draft"].revision, draft.revision)
        self.assertEqual(len(app.session_state["creator_history"].past), depth)
        app.button(key=self.key(app, "remove", 1)).click().run()
        self.assertEqual(app.button(key=self.key(app, "pick", 2)).label, "Image 1")
        self.assertEqual(app.slider(key=self.key(app, "x", 2)).value, 18)

    def test_duplicate_focus_sliders_export_and_history(self):
        app = self.app()
        self.add(app)
        app.toggle(key="creator_canvas_mode").set_value(True).run()
        before = self.download.call_args.kwargs["data"]
        history = app.session_state["creator_history"]
        depth = len(history.past)
        app.button(key=self.key(app, "duplicate")).click().run()
        self.assertFalse(app.exception)
        self.assertEqual(self.scene["focusImage"], 2)
        self.assertEqual([o["id"] for o in self.scene["objects"] if o["kind"] == "image"], [1, 2])
        self.assertEqual(app.slider(key=self.key(app, "x", 2)).value, 14)
        self.assertEqual(app.number_input(key=self.key(app, "y_number", 2)).value, 14)
        self.assertEqual(len(history.past), depth + 1)
        after = self.download.call_args.kwargs["data"]
        self.assertNotEqual(after, before)
        self.assertEqual(after, app.session_state["creator_render"].png)
        app.button(key="creator_undo").click().run()
        self.assertEqual(self.download.call_args.kwargs["data"], before)
        self.assertEqual(len(history.past), depth)
        app.button(key="creator_redo").click().run()
        self.assertEqual(self.scene["focusImage"], 2)
        self.assertEqual(self.download.call_args.kwargs["data"], after)
        self.assertEqual(len(history.past), depth + 1)

    def test_visibility_scene_export_history_and_hidden_gestures(self):
        app = self.app()
        self.add(app)
        lower_png = self.download.call_args.kwargs["data"]
        self.add(app, "red")
        app.toggle(key="creator_canvas_mode").set_value(True).run()
        both_png = self.download.call_args.kwargs["data"]
        depth = len(app.session_state["creator_history"].past)
        for action, visible in (("visibility", False), ("creator_undo", True),
                                ("creator_redo", False), ("visibility", True)):
            key = self.key(app, action, 2) if action == "visibility" else action
            app.button(key=key).click().run()
            self.assertFalse(app.exception)
            self.assertEqual([o["id"] for o in self.scene["objects"] if o["kind"] == "image"],
                             [1, 2] if visible else [1])
            png = both_png if visible else lower_png
            self.assertEqual(self.download.call_args.kwargs["data"], png)
            self.assertEqual(app.session_state["creator_render"].png, png)
            self.assertEqual(app.button(key=self.key(app, "visibility", 2)).label, "Hide" if visible else "Show")
            if not visible:
                self.drag(app, "image", .7, .7, id=2)
                self.assertEqual(len(app.session_state["creator_history"].past), depth + 1)
        self.assertEqual(len(app.session_state["creator_history"].past), depth + 2)

    def test_transforms_match_slider_exports(self):
        app = self.app()
        self.add(app)
        app.toggle(key="creator_canvas_mode").set_value(True).run()
        caption = "creator_caption_0_1_"
        app.text_area(key=caption + "text").set_value("wrapped caption " * 4).run()
        app.slider(key=caption + "width").set_value(28.0).run()
        expected = self.download.call_args.kwargs["data"]
        app.slider(key=caption + "width").set_value(75.0).run()
        font = app.slider(key=caption + "font_size").value
        self.edit(app, "caption", "resize", width=0.28)
        self.assertEqual(app.slider(key=caption + "width").value, 28)
        self.assertEqual(app.slider(key=caption + "font_size").value, font)
        self.assertEqual(self.download.call_args.kwargs["data"], expected)

        controls = dict(x=-12.0, y=7.0, width=63.0, height=21.0, rotation=-36.0)
        app.slider(key=self.key(app, "opacity")).set_value(55).run()
        for fit in ("contain", "cover"):
            with self.subTest(fit=fit):
                app.selectbox(key=self.key(app, "fit")).select(fit).run()
                for name, value in controls.items():
                    app.slider(key=self.key(app, name)).set_value(value).run()
                expected = self.download.call_args.kwargs["data"]
                scene_image = self.scene["objects"][0]
                self.assertEqual((scene_image["rotation"], scene_image["fit"], scene_image["opacity"]),
                                 (-36, fit, 55))
                app.slider(key=self.key(app, "width")).set_value(33.0).run()
                app.slider(key=self.key(app, "rotation")).set_value(21.0).run()
                self.edit(app, "image", "resize", x=-0.12, y=0.07, width=0.63, height=0.21)
                self.edit(app, "image", "rotate", rotation=-36)
                self.assertEqual(self.download.call_args.kwargs["data"], expected)
                for name, value in controls.items():
                    self.assertAlmostEqual(app.slider(key=self.key(app, name)).value, value)
                    self.assertAlmostEqual(app.number_input(key=self.key(app, name) + "_number").value, value)

    def test_bidirectional_geometry_and_exact_export(self):
        app = self.app()
        self.add(app)
        app.text_area(key="creator_caption_0_1_text").set_value("drag me").run()
        app.toggle(key="creator_canvas_mode").set_value(True).run()
        for kind, key in (("image", self.key(app, "x")), ("caption", "creator_caption_0_1_x")):
            with self.subTest(kind=kind):
                app.slider(key=key).set_value(35.0).run()
                expected = self.download.call_args.kwargs["data"]
                target = next(o for o in self.scene["objects"] if o["kind"] == kind)
                self.assertEqual(target["x"], 0.35)
                app.slider(key=key).set_value(12.0).run()
                self.drag(app, kind, 0.35, target["y"])
                self.assertEqual(app.slider(key=key).value, 35)
                self.assertEqual(self.download.call_args.kwargs["data"], expected)
                if kind == "image":
                    self.assertEqual(app.number_input(key=key + "_number").value, 35)

    def test_history_restores_canvas_controls_and_rejects_stale_release(self):
        app = self.app()
        self.add(app)
        app.toggle(key="creator_canvas_mode").set_value(True).run()
        before = self.download.call_args.kwargs["data"]
        self.drag(app, "image", 0.5, 0.4)
        after = self.download.call_args.kwargs["data"]
        self.assertNotEqual(before, after)
        self.drag(app, "image", 0.5, 0.4)
        app.button(key="test_release").click().run()
        old_token = self.scene["token"]
        app.button(key="creator_undo").click().run()
        self.assertNotEqual(self.scene["token"], old_token)
        self.assertEqual(self.download.call_args.kwargs["data"], before)
        self.assertEqual(app.slider(key=self.key(app, "x")).value, 10)
        self.drag(app, "image", 0.9, 0.8, draft_token=old_token)
        self.assertEqual(self.scene["objects"][0]["x"], 0.1)
        app.button(key="creator_redo").click().run()
        self.assertEqual(self.scene["objects"][0]["x"], 0.5)
        self.assertEqual(app.number_input(key=self.key(app, "x_number")).value, 50)
        self.assertEqual(self.download.call_args.kwargs["data"], after)
        self.assertFalse(app.exception)

    def test_replay_replacement_navigation_and_fallback(self):
        app = self.app()
        app.toggle(key="creator_canvas_mode").set_value(True).run()
        self.drag(app, "caption", 0.2, 0.3)
        original = app.session_state["creator_draft"]
        old_token = self.scene["token"]
        app.button(key="test_release").click().run()
        self.drag(app, "caption", -1, 0)
        self.assertIs(original, app.session_state["creator_draft"])
        self.files["creator_upload_0"] = creator_tests.upload("green")
        app.run()
        self.assertNotEqual(old_token, self.scene["token"])
        self.drag(app, "caption", 0.8, 0.8, draft_token=old_token)
        self.assertEqual(app.session_state["creator_draft"].revision, 0)
        app.button(key="creator_back").click().run()
        self.assertNotIn("creator_canvas_editor", app.session_state)
        app.button(key="create").click().run()
        with patch.object(creator_component, "available", return_value=False):
            app.run()
            app.slider(key="creator_caption_0_1_x").set_value(50.0).run()
            self.assertEqual(app.session_state["creator_draft"].captions[0].x, 0.5)
            self.assertFalse(app.exception)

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

    def drag(self, app, kind, x, y, **changes):
        editor = app.session_state["creator_canvas_editor"]
        self.event = dict(operation="drag", kind=kind, id=1, x=x, y=y,
                          draft_token=editor.draft_token, expected_revision=editor.draft.revision,
                          sequence=editor.last_sequence + 1)
        self.event.update(changes)
        app.button(key="test_release").click().run()
        self.assertFalse(app.exception)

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

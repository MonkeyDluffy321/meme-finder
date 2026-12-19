from io import BytesIO

from PIL import Image
import pytest

from utils.creator import CreatorDraft, CreatorError
from utils.creator_canvas import CanvasEditor


@pytest.fixture
def editor():
    source = BytesIO()
    Image.new("RGB", (12, 8), "blue").save(source, "PNG")
    draft = CreatorDraft.from_bytes(source.getvalue())
    return CanvasEditor(draft.add_caption(text="second").add_image_layer(source.getvalue()))


def drag(editor, **changes):
    return {
        "operation": "drag", "kind": "caption", "id": 1,
        "draft_token": editor.draft_token, "expected_revision": editor.draft.revision,
        "sequence": editor.last_sequence + 1, "x": 0.25, "y": 0.75, **changes,
    }


@pytest.mark.parametrize("kind,object_id,x,y", [
    ("caption", 1, 0, 1), ("caption", 2, 1, 0), ("image", 1, -1, 1),
    ("image", 1, 1, -1), ("image", 1, -0.125, 0.625),
])
def test_drag_matches_one_model_update(editor, kind, object_id, x, y):
    original = editor.draft
    update = original.update_caption if kind == "caption" else original.update_image_layer
    result = editor.apply_drag(drag(editor, kind=kind, id=object_id, x=x, y=y))
    assert result.draft == update(object_id, x=x, y=y)
    assert result.draft.revision == original.revision + 1
    assert result.draft_token == editor.draft_token
    assert result.last_sequence == 1
    assert editor.last_sequence == 0


@pytest.mark.parametrize("kind", ["caption", "image"])
def test_noop_consumes_sequence_without_replacing_draft(editor, kind):
    target = (editor.draft.captions if kind == "caption" else editor.draft.image_layers)[0]
    event = drag(editor, kind=kind, x=target.x, y=target.y)
    result = editor.apply_drag(event)
    assert result.draft is editor.draft
    with pytest.raises(CreatorError):
        result.apply_drag(event)
    assert result.apply_drag(drag(result)).draft.revision == editor.draft.revision + 1


def test_replay_and_competing_events(editor):
    event = drag(editor)
    result = editor.apply_drag(event)
    for replay in (event, {**event, "sequence": 2}, drag(result, sequence=1)):
        with pytest.raises(CreatorError):
            result.apply_drag(replay)


def test_replacement_rejects_delayed_event_with_matching_revision_and_ids(editor):
    replacement = CanvasEditor(editor.draft)
    assert replacement.draft_token != editor.draft_token
    with pytest.raises(CreatorError):
        replacement.apply_drag(drag(editor))
    assert replacement.last_sequence == 0


@pytest.mark.parametrize("changes", [
    {"operation": "resize"}, {"width": 0.4}, {"kind": []}, {"kind": "layer"},
    {"kind": "image", "id": 2}, {"id": 99}, {"id": 0}, {"id": True}, {"id": 1.0},
    {"draft_token": None}, {"draft_token": ""}, {"expected_revision": True},
    {"expected_revision": 2.0}, {"expected_revision": -1}, {"expected_revision": 3},
    {"sequence": True}, {"sequence": 1.0}, {"sequence": 0}, {"sequence": -1},
    {"x": -0.01}, {"y": 1.01}, {"kind": "image", "x": -1.01},
    {"kind": "image", "y": 1.01}, {"x": "0.5"}, {"y": False}, {"x": None},
    {"x": float("nan")}, {"y": float("inf")}, {"x": -float("inf")}, {"y": 10**400},
])
def test_invalid_event_is_atomic(editor, changes):
    original = editor.draft
    position = (original.captions[0].x, original.captions[0].y)
    with pytest.raises(CreatorError):
        editor.apply_drag(drag(editor, **changes))
    assert editor.draft is original
    assert (original.captions[0].x, original.captions[0].y) == position
    assert editor.last_sequence == 0


def test_requires_complete_object(editor):
    event = drag(editor)
    for field in event:
        with pytest.raises(CreatorError):
            editor.apply_drag({k: v for k, v in event.items() if k != field})
    for malformed in (None, [], "drag"):
        with pytest.raises(CreatorError):
            editor.apply_drag(malformed)


def transform(editor, operation, kind, **geometry):
    event = drag(editor, kind=kind, operation=operation)
    del event["x"], event["y"]
    return {**event, **geometry}


@pytest.mark.parametrize("operation,kind,geometry", [
    ("resize", "image", dict(x=-0.22, y=0.15, width=0.01, height=1)),
    ("rotate", "image", dict(rotation=-180)),
    ("rotate", "image", dict(rotation=180)),
    ("resize", "caption", dict(width=0.42)),
])
def test_transform_atomic_replay_and_noop(editor, operation, kind, geometry):
    event = transform(editor, operation, kind, **geometry)
    updated = editor.apply_event(event)
    method = editor.draft.update_caption if kind == "caption" else editor.draft.update_image_layer
    assert updated.draft == method(1, **geometry)
    assert updated.draft.revision == editor.draft.revision + 1
    with pytest.raises(CreatorError):
        updated.apply_event(event)
    noop = updated.apply_event(transform(updated, operation, kind, **geometry))
    assert noop.draft is updated.draft
    assert noop.last_sequence == updated.last_sequence + 1
    for field in event:
        with pytest.raises(CreatorError):
            editor.apply_event({k: v for k, v in event.items() if k != field})


@pytest.mark.parametrize("changes", [
    {"draft_token": "replaced"}, {"expected_revision": -1}, {"sequence": 0}, {"id": False},
    {"id": 99}, {"kind": "caption"}, {"operation": []}, {"rotation": 45}, {"height": 0},
    {"width": -0.1}, {"width": 1.01}, {"x": -1.01}, {"y": float("inf")},
    {"width": True}, {"height": "0.3"}, {"width": float("nan")}, {"font_size": 64},
])
def test_resize_rejects_entire_event(editor, changes):
    event = transform(editor, "resize", "image", x=-0.1, y=0.4, width=1, height=0.5)
    with pytest.raises(CreatorError):
        editor.apply_event({**event, **changes})
    assert editor.last_sequence == 0
    assert editor.draft.image_layers[0].x == 0.1


@pytest.mark.parametrize("kind,rotation", [
    ("caption", 10), ("image", 181), ("image", -181), ("image", True), ("image", float("nan")),
])
def test_invalid_rotation(editor, kind, rotation):
    with pytest.raises(CreatorError):
        editor.apply_event(transform(editor, "rotate", kind, rotation=rotation))

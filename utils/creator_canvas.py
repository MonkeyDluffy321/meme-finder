"""Session-local contract for completed canvas gestures. Coordinates are canvas fractions."""

from dataclasses import dataclass, field, replace
from uuid import uuid4

from utils.creator import CreatorDraft, CreatorError


_HEADER = {"operation", "kind", "id", "draft_token", "expected_revision", "sequence"}
_GEOMETRY = {
    ("drag", "caption"): ("x", "y"), ("drag", "image"): ("x", "y"),
    ("resize", "caption"): ("width",),
    ("resize", "image"): ("x", "y", "width", "height"),
    ("rotate", "image"): ("rotation",),
}


@dataclass(frozen=True)
class CanvasEditor:
    """Create a fresh editor for each replacement draft, even for identical pixels.

    Apply events serially to the latest editor and retain the returned editor.
    Sequence numbers increase within one draft instance, including across remounts.
    """

    draft: CreatorDraft
    draft_token: str = field(default_factory=lambda: uuid4().hex)
    last_sequence: int = 0

    def apply_drag(self, event: object) -> "CanvasEditor":
        if type(event) is not dict or event.get("operation") != "drag":
            raise CreatorError("Expected a canvas drag.")
        return self.apply_event(event)

    def apply_event(self, event: object) -> "CanvasEditor":
        """Return the accepted state, or raise CreatorError without changing state."""
        if type(event) is not dict or any(type(event.get(k)) is not str for k in ("operation", "kind")):
            raise CreatorError("Expected a canvas operation and object kind.")
        fields = _GEOMETRY.get((event["operation"], event["kind"]))
        if fields is None or event.keys() != _HEADER.union(fields):
            raise CreatorError("Unexpected canvas operation or geometry fields.")
        if event["draft_token"] != self.draft_token:
            raise CreatorError("This drag belongs to a different draft.")
        revision = event["expected_revision"]
        if type(revision) is not int or revision != self.draft.revision:
            raise CreatorError("The draft revision does not match this drag.")
        sequence = event["sequence"]
        if type(sequence) is not int or sequence <= self.last_sequence:
            raise CreatorError("Expected a new drag sequence number.")
        object_id = event["id"]
        if type(object_id) is not int or object_id < 1:
            raise CreatorError("Expected a positive integer object ID.")

        if event["kind"] == "caption":
            objects, update, minimum = self.draft.captions, self.draft.update_caption, 0
        elif event["kind"] == "image":
            objects, update, minimum = self.draft.visible_image_layers, self.draft.update_image_layer, -1
        else:
            raise CreatorError("Expected a caption or image.")

        target = next((item for item in objects if item.id == object_id), None)
        if target is None:
            raise CreatorError("No object of that kind has this ID.")
        limits = {"x": (minimum, 1), "y": (minimum, 1), "width": (0.01, 1),
                  "height": (0.01, 1), "rotation": (-180, 180)}
        geometry = {field: event[field] for field in fields}
        for field, value in geometry.items():
            low, high = limits[field]
            if type(value) not in (int, float) or not low <= value <= high:
                raise CreatorError(f"Canvas {field} must be a number from {low} to {high}.")

        draft = self.draft
        if any(value != getattr(target, field) for field, value in geometry.items()):
            draft = update(object_id, **geometry)
        return replace(self, draft=draft, last_sequence=sequence)

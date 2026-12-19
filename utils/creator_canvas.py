"""Session-local contract for completed canvas drags. Coordinates are canvas fractions."""

from dataclasses import dataclass, field, replace
from uuid import uuid4

from utils.creator import CreatorDraft, CreatorError


_DRAG_FIELDS = {"operation", "kind", "id", "draft_token", "expected_revision", "sequence", "x", "y"}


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
        """Return the accepted state, or raise CreatorError without changing state."""
        if type(event) is not dict or event.keys() != _DRAG_FIELDS or event["operation"] != "drag":
            raise CreatorError("Expected a canvas drag with exactly the required fields.")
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
            objects, update, minimum = self.draft.image_layers, self.draft.update_image_layer, -1
        else:
            raise CreatorError("Expected a caption or image.")

        target = next((item for item in objects if item.id == object_id), None)
        if target is None:
            raise CreatorError("No object of that kind has this ID.")
        x, y = event["x"], event["y"]
        for value in (x, y):
            if type(value) not in (int, float) or not minimum <= value <= 1:
                raise CreatorError(f"Drag coordinates must be numbers from {minimum} to 1.")

        draft = self.draft
        if (x, y) != (target.x, target.y):
            draft = update(object_id, x=x, y=y)
        return replace(self, draft=draft, last_sequence=sequence)

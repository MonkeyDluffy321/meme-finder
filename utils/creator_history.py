"""Bounded snapshots for one Creator session and base image."""

from dataclasses import dataclass, field, replace

from utils.creator import CreatorDraft


@dataclass
class DraftHistory:
    past: list[CreatorDraft] = field(default_factory=list, repr=False)
    future: list[CreatorDraft] = field(default_factory=list, repr=False)

    MAX_STATES = 20
    MAX_BYTES = 16 * 1024 * 1024

    def _trim(self, current):
        # Only charge PNGs kept alive by history. Base bytes are shared by all
        # revisions. Count by identity so separate, equal uploads still cost RAM.
        seen = {id(layer.image_png) for layer in current.image_layers}
        remaining = self.MAX_BYTES
        # Keep the closest undo and redo steps, dropping distant tails.
        for depth in range(1, self.MAX_STATES + 1):
            for stack in (self.past, self.future):
                if len(stack) < depth:
                    continue
                draft = stack[-depth]
                images = {id(layer.image_png): layer.image_png for layer in draft.image_layers
                          if id(layer.image_png) not in seen}
                cost = sum(map(len, images.values()))
                if cost > remaining:
                    del stack[:len(stack) - depth + 1]
                else:
                    remaining -= cost
                    seen.update(images)

    def record(self, current, updated):
        if current.captions == updated.captions and current.image_layers == updated.image_layers:
            return current
        self.future.clear()
        self.past.append(current)
        del self.past[:-self.MAX_STATES]
        self._trim(updated)
        return updated

    def restore(self, current, redo=False):
        source, destination = (self.future, self.past) if redo else (self.past, self.future)
        if not source:
            return current
        restored = replace(source[-1], revision=current.revision + 1)
        source.pop()
        destination.append(current)
        self._trim(restored)
        return restored

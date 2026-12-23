from utils.creator import CreatorDraft
from utils.creator_history import DraftHistory
from test_image_layers import picture


def test_limit_isolation_noop_and_branch():
    history = DraftHistory()
    other = DraftHistory()
    draft = CreatorDraft.from_bytes(picture()).add_image_layer(picture("red"))
    source = draft.image_layers[0].image_png
    for angle in range(1, 26):
        draft = history.record(draft, draft.update_image_layer(1, rotation=angle))
    assert not other.past
    assert len(history.past) == 20
    assert all(item.image_layers[0].image_png is source for item in history.past)
    for _ in range(20):
        draft = history.restore(draft)
    assert draft.image_layers[0].rotation == 5
    assert history.restore(draft) is draft
    assert history.record(draft, draft.update_image_layer(1, rotation=5)) is draft
    assert len(history.future) == 20
    draft = history.restore(draft, redo=True)
    assert draft.image_layers[0].rotation == 6
    history.record(draft, draft.update_image_layer(1, opacity=40))
    assert not history.future


def test_history_counts_shared_images_once_and_evicts_oldest():
    history = DraftHistory()
    draft = CreatorDraft.from_bytes(picture()).add_image_layer(picture("red"))
    history.MAX_BYTES = len(draft.image_layers[0].image_png)
    draft = history.record(draft, draft.add_caption())
    draft = history.record(draft, draft.remove_caption(1))
    draft = history.record(draft, draft.replace_image_layer(1, picture("green")))
    assert len(history.past) == 3
    history.MAX_BYTES = 0
    draft = history.record(draft, draft.remove_image_layer(1))
    assert not history.past
    assert not draft.image_layers

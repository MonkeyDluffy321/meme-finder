"""Streamlit v2 canvas bridge. Only content-addressed local PNG URLs cross on reruns."""

from dataclasses import replace
from io import BytesIO
from pathlib import Path

import streamlit as st
from streamlit import runtime

from utils.rendering import caption_tile, layout_caption, load_font


ASSETS = Path(__file__).with_name("canvas_assets")


def available():
    return hasattr(st.components, "v2") and hasattr(st.components.v2, "component")


@st.cache_resource
def component():
    # Bind the UMD distribution to a module-local export.
    library = (ASSETS / "konva-10.0.0" / "konva.min.js").read_text("utf-8")
    script = "const module = {exports:{}}; const exports = module.exports;\n" + library
    script += "\nconst K = module.exports;\n" + (ASSETS / "drag.js").read_text("utf-8")
    return st.components.v2.component("creator_drag_canvas", js=script)


def _url(content, slot):
    # Re-register on each run to keep media alive for this Streamlit session.
    path = runtime.get_instance().media_file_mgr.add(content, "image/png", "creator_canvas." + slot)
    prefix = st.get_option("server.baseUrlPath").strip("/")
    return ("/" + prefix if prefix else "") + path


def scene(editor, cache):
    draft = editor.draft
    size = draft.width, draft.height
    objects = []
    numbers = {layer.id: i for i, layer in enumerate(draft.image_layers, 1)}
    live = set()
    for kind, items in (("image", draft.visible_image_layers), ("caption", draft.captions)):
        for item in items:
            slot = f"{kind}.{item.id}"
            if kind == "image":
                objects.append(dict(kind=kind, id=item.id, number=numbers[item.id], x=item.x, y=item.y,
                                    width=max(1, int(item.width * size[0])),
                                    height=max(1, int(item.height * size[1])), rotation=item.rotation,
                                    fit=item.fit, opacity=item.opacity, url=_url(item.image_png, slot)))
                continue
            live.add(slot)
            origin = replace(item, x=0, y=0)
            signature = (size, origin)
            if slot not in cache or cache[slot][0] != signature:
                font = load_font(origin.font_size)
                tile = caption_tile(origin, layout_caption(origin, size, font), font)
                buffer = BytesIO()
                tile.save(buffer, format="PNG")
                cache[slot] = signature, buffer.getvalue(), tile.width, tile.height
            _, png, width, height = cache[slot]
            objects.append(dict(kind=kind, id=item.id, x=item.x, y=item.y,
                                width=width, height=height, url=_url(png, slot)))
    for slot in cache.keys() - live:
        del cache[slot]
    return dict(width=draft.width, height=draft.height, base=_url(draft.base_png, "base"),
                objects=objects, token=editor.draft_token, revision=draft.revision,
                sequence=editor.last_sequence)

"""Streamlit v2 canvas bridge. Only content-addressed local PNG URLs cross on reruns."""

from dataclasses import replace
from io import BytesIO
from pathlib import Path

import streamlit as st
from streamlit import runtime

from utils.rendering import caption_tile, image_layer_tile, layout_caption, load_font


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
    live = set()
    for kind, items in (("image", draft.image_layers), ("caption", draft.captions)):
        for item in items:
            slot = f"{kind}.{item.id}"
            live.add(slot)
            if kind == "image":
                signature = (size, item.digest, item.width, item.height, item.rotation, item.fit, item.opacity)
            else:
                origin = replace(item, x=0, y=0)
                signature = (size, origin)
            if slot not in cache or cache[slot][0] != signature:
                if kind == "image":
                    tile, dx, dy = image_layer_tile(item, size)
                else:
                    font = load_font(origin.font_size)
                    tile = caption_tile(origin, layout_caption(origin, size, font), font)
                    dx = dy = 0
                buffer = BytesIO()
                tile.save(buffer, format="PNG")
                cache[slot] = signature, buffer.getvalue(), dx, dy, tile.width, tile.height
            _, png, dx, dy, width, height = cache[slot]
            objects.append(dict(kind=kind, id=item.id, x=item.x, y=item.y, dx=dx, dy=dy,
                                width=width, height=height, url=_url(png, slot)))
    for slot in cache.keys() - live:
        del cache[slot]
    return dict(width=draft.width, height=draft.height, base=_url(draft.base_png, "base"),
                objects=objects, token=editor.draft_token, revision=draft.revision,
                sequence=editor.last_sequence)

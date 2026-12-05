import io

from pptx import Presentation
from pptx.shapes.group import GroupShape
from pypdf import PdfReader

# a page with fewer visible characters than this is probably a scan or a figure
LOW_TEXT_CHARS = 50
MAX_PAGES = 1000


def _shape_text(shapes):
    for shape in shapes:
        if isinstance(shape, GroupShape):
            yield from _shape_text(shape.shapes)
        elif shape.has_text_frame:
            yield shape.text_frame.text
        elif getattr(shape, "has_table", False):
            for row in shape.table.rows:
                yield " | ".join(cell.text for cell in row.cells)


def _slide_text(slide):
    parts = list(_shape_text(slide.shapes))
    if slide.has_notes_slide and slide.notes_slide.notes_text_frame:
        parts.append(slide.notes_slide.notes_text_frame.text)
    return "\n".join(parts)


def parse(kind, data):
    # shortcut: parsing runs in this process with no memory limit; sandbox it before opening uploads to the public.
    if kind == "pdf":
        items, extract = PdfReader(io.BytesIO(data)).pages, lambda page: page.extract_text()
    else:
        items, extract = Presentation(io.BytesIO(data)).slides, _slide_text
    if len(items) > MAX_PAGES:
        raise ValueError(f"More than {MAX_PAGES} pages.")
    pages = []
    for number, item in enumerate(items, 1):
        # Postgres rejects NUL and unpaired surrogates, both of which broken PDFs produce
        text = (extract(item) or "").replace("\x00", "").encode("utf-8", "ignore").decode().strip()
        pages.append({"number": number, "text": text, "low_text": len("".join(text.split())) < LOW_TEXT_CHARS})
    return pages

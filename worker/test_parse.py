import io
import unittest

from pptx import Presentation
from pptx.util import Inches
from pypdf import PdfWriter

from parse import parse


def saved(obj, method):
    buf = io.BytesIO()
    getattr(obj, method)(buf)
    return buf.getvalue()


class ParseTest(unittest.TestCase):
    def test_pptx_reads_groups_tables_notes_and_flags_empty_slides(self):
        deck = Presentation()
        slide = deck.slides.add_slide(deck.slide_layouts[6])
        group = slide.shapes.add_group_shape()
        group.shapes.add_textbox(0, 0, Inches(1), Inches(1)).text_frame.text = "grouped text " * 5
        table = slide.shapes.add_table(1, 2, 0, 0, Inches(2), Inches(1)).table
        table.cell(0, 0).text, table.cell(0, 1).text = "left", "right"
        slide.notes_slide.notes_text_frame.text = "speaker note"
        deck.slides.add_slide(deck.slide_layouts[6])
        first, second = parse("pptx", saved(deck, "save"))
        for expected in ("grouped text", "left | right", "speaker note"):
            self.assertIn(expected, first["text"])
        self.assertFalse(first["low_text"])
        self.assertEqual((second["number"], second["low_text"]), (2, True))

    def test_blank_pdf_page_is_low_text(self):
        pdf = PdfWriter()
        pdf.add_blank_page(width=200, height=200)
        self.assertEqual(parse("pdf", saved(pdf, "write")), [{"number": 1, "text": "", "low_text": True}])

    def test_aes_pdf_without_open_password_is_read(self):
        pdf = PdfWriter()
        pdf.add_blank_page(width=200, height=200)
        pdf.encrypt(user_password="", owner_password="owner", algorithm="AES-256")
        self.assertEqual(len(parse("pdf", saved(pdf, "write"))), 1)


if __name__ == "__main__":
    unittest.main()

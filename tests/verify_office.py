"""Verify exported packages with external parsers; does not test browser UI."""
import sys
from pathlib import Path
from zipfile import ZipFile
from lxml import etree
from docx import Document
from openpyxl import load_workbook
from pptx import Presentation
p=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/assignment-maker-fixtures')
for name in ('report.docx','budget.xlsx','deck.pptx'):
    with ZipFile(p/name) as z:
        assert z.testzip() is None
        for n in z.namelist():
            if n.endswith(('.xml','.rels')): etree.fromstring(z.read(n))
        if name=='deck.pptx':
            assert b'p159:morph' in z.read('ppt/slides/slide2.xml')
            assert b'Speaker note' in z.read('ppt/notesSlides/notesSlide1.xml')
    print(name+': ZIP integrity and well-formed XML passed')
d=Document(p/'report.docx')
assert [a.text for a in d.paragraphs]==['Project report','Assignment-Maker test report']
assert d.paragraphs[0].style.name=='Heading 1'
w=load_workbook(p/'budget.xlsx')
assert w.active['B4'].value=='=SUM(B2:B3)'
assert load_workbook(p/'budget.xlsx',data_only=True).active['B4'].value==3000
s=Presentation(p/'deck.pptx')
assert len(s.slides)==2 and s.slides[0].shapes[0].text=='Presentation title'
assert s.slides[1].shapes[0].name==s.slides[0].shapes[0].name
print('Independent DOCX, XLSX, PPTX readers: fixture assertions passed')

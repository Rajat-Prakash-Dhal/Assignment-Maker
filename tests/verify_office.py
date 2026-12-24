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
            assert b'advTm="3000"' in z.read('ppt/slides/slide2.xml')
            assert b'Speaker note' in z.read('ppt/notesSlides/notesSlide1.xml')
    print(name+': ZIP integrity and well-formed XML passed')
d=Document(p/'report.docx')
assert [a.text for a in d.paragraphs]==['Project report','Assignment-Maker test report2']
assert d.paragraphs[0].style.name=='Heading 1'
assert d.sections[0].header.paragraphs[0].text=='Assignment'
assert d.sections[0].footer.paragraphs[0].text.startswith('Student · Page ')
assert d.sections[0].top_margin.twips==1440
assert d.sections[0].left_margin.twips==1800
assert d.sections[0].right_margin.twips==960
assert d.sections[0].bottom_margin.twips==1320
assert d.sections[0].header_distance.twips==630 and d.sections[0].footer_distance.twips==540
assert d.sections[0].different_first_page_header_footer
assert d.sections[0].first_page_header.paragraphs[0].text=='First page'
r=d.sections[0].header.paragraphs[0].runs[0]
assert r.bold and r.italic and r.font.size.pt==15.5
assert d.paragraphs[1].runs[0].font.size.pt==14.5 and d.paragraphs[1].runs[0].bold
assert d.paragraphs[1].runs[-1].font.subscript
assert d.paragraphs[1].paragraph_format.line_spacing==1.5
with ZipFile(p/'report.docx') as z:
    ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
    main=etree.fromstring(z.read('word/document.xml'))
    attr='{'+ns['w']+'}'
    assert main.find('.//w:pgBorders',ns).get(attr+'offsetFrom')=='text'
    top=main.find('.//w:pgBorders/w:top',ns)
    assert top.get(attr+'val')=='double' and top.get(attr+'sz')=='20' and top.get(attr+'space')=='8'
    assert main.find('.//w:pgBorders/w:right',ns) is None
    assert main.find('.//w:pgNumType',ns).get(attr+'start')=='3'
    assert main.find('.//w:pgNumType',ns).get(attr+'fmt')=='upperRoman'
    foot=etree.fromstring(z.read('word/footer1.xml'))
    assert [f.get(attr+'instr').strip() for f in foot.findall('.//w:fldSimple',ns)]==['PAGE','NUMPAGES']
w=load_workbook(p/'budget.xlsx')
assert w.active['B4'].value=='=SUM(B2:B3)'
assert w.active.freeze_panes=='B2'
assert not w.active.sheet_view.showGridLines
assert len(w.active.data_validations.dataValidation)==2
assert len(w.active._charts)==1
assert w.active.page_setup.orientation=='landscape'
assert load_workbook(p/'budget.xlsx',data_only=True).active['B4'].value==3000
s=Presentation(p/'deck.pptx')
assert s.slide_width==9144000 and s.slide_height==6858000
assert len(s.slides)==2 and s.slides[0].shapes[0].text=='Presentation title'
assert s.slides[1].shapes[0].name==s.slides[0].shapes[0].name
print('Independent DOCX, XLSX, PPTX readers: fixture assertions passed')

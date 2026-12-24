"""Optional integration test: python -m pip install playwright python-docx openpyxl python-pptx; then playwright install chromium.
Start npm start in another terminal. This uses only the local test site."""
import os, pathlib, tempfile, json, base64
from playwright.sync_api import sync_playwright
from docx import Document
from openpyxl import load_workbook
from pptx import Presentation
from zipfile import ZipFile
from lxml import etree

base=os.environ.get('TEST_URL','http://127.0.0.1:5173')
out=pathlib.Path(os.environ.get('TEST_OUTPUT',tempfile.mkdtemp(prefix='assignment-smoke-')))
out.mkdir(parents=True,exist_ok=True)
errors=[]
def export(page,action,path,confirm=False):
    page.locator('#export-btn').click()
    with page.expect_download(timeout=20000) as dl:
        page.locator('[data-action="'+action+'"]').click()
        if confirm: page.locator('.modal .primary').click()
    dl.value.save_as(path)
def save(page):
    page.locator('#save-now').click()
    page.wait_for_function("document.getElementById('save-status')?.textContent.includes('Saved on this device')")
def validate_xml(path):
    with ZipFile(path) as z:
        assert z.testzip() is None
        for n in z.namelist():
            if n.endswith(('.xml','.rels')): etree.fromstring(z.read(n))
with sync_playwright() as p:
    launch={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage']}
    if os.environ.get('CHROMIUM_EXECUTABLE'): launch['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
    browser=p.chromium.launch(**launch)
    ctx=browser.new_context(accept_downloads=True,viewport={'width':1440,'height':950})
    page=ctx.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('dialog',lambda d:d.accept())
    page.goto(base)
    page.get_by_text('Your space to create.').wait_for()
    page.screenshot(path=str(out/'home.png'))
    page.locator('[data-create="doc"]').click()
    paper=page.locator('.paper')
    paper.wait_for()
    page.locator('#file-title').fill('Smoke report')
    paper.fill('Assignment-Maker test report')
    paper.press('Control+End')
    paper.press('Enter')
    page.keyboard.type('Second paragraph')
    save(page)
    export(page,'office',out/'report.docx',True)
    export(page,'native',out/'report.amaker')
    validate_xml(out/'report.docx')
    assert 'Assignment-Maker test report' in '\n'.join(x.text for x in Document(out/'report.docx').paragraphs)
    page.screenshot(path=str(out/'document.png'))
    page.locator('#back').click()
    page.get_by_text('Smoke report',exact=True).wait_for()
    page.reload()
    page.get_by_text('Smoke report',exact=True).click()
    assert 'Second paragraph' in page.locator('.paper').inner_text()
    page.locator('#back').click()
    # Native import restores a separate copy.
    page.locator('#open-file').set_input_files(str(out/'report.amaker'))
    page.locator('.paper').wait_for()
    assert 'Assignment-Maker test report' in page.locator('.paper').inner_text()
    page.locator('#back').click()
    # Office import/export round-trip for common subset.
    page.locator('#open-file').set_input_files(str(out/'report.docx'))
    page.locator('.paper').wait_for()
    assert 'Assignment-Maker test report' in page.locator('.paper').inner_text()
    page.locator('#back').click()
    page.locator('[data-template="sheet:budget"]').click()
    page.locator('.grid-table').wait_for()
    assert page.locator('[data-cell="B4"]').inner_text()=='3000'
    page.locator('[data-cell="B2"]').click()
    page.locator('#formula').fill('1250')
    page.locator('#formula').press('Enter')
    assert page.locator('[data-cell="B4"]').inner_text()=='3250'
    save(page)
    export(page,'office',out/'budget.xlsx',True);validate_xml(out/'budget.xlsx')
    wb=load_workbook(out/'budget.xlsx')
    assert wb.active['B2'].value==1250 and wb.active['B4'].value=='=SUM(B2:B3)'
    assert load_workbook(out/'budget.xlsx',data_only=True).active['B4'].value==3250
    page.screenshot(path=str(out/'sheet.png'))
    page.locator('#back').click()
    page.locator('#open-file').set_input_files(str(out/'budget.xlsx'))
    page.locator('.grid-table').wait_for()
    assert page.locator('[data-cell="B4"]').inner_text()=='3250'
    page.locator('#back').click()
    page.locator('[data-create="slides"]').click()
    page.locator('.slide-canvas').wait_for()
    page.locator('#file-title').fill('Smoke slides')
    page.locator('#add-text').click()
    page.locator('[data-prop="text"]').fill('Test slide object')
    page.locator('[data-prop="text"]').press('Tab')
    page.locator('#dup-slide').click()
    # Select a text object via click and change X; duplicate uses source object IDs.
    page.locator('#add-ellipse').click()
    page.locator('[data-prop="fill"]').fill('#7744bb')
    page.locator('[data-prop="fill"]').dispatch_event('change')
    save(page)
    page.screenshot(path=str(out/'slides.png'))
    page.locator('#present').click();page.locator('.present').wait_for()
    assert '2 / 2' in page.locator('#position').inner_text()
    page.locator('#prev').click();assert '1 / 2' in page.locator('#position').inner_text()
    page.locator('#next').click();assert '2 / 2' in page.locator('#position').inner_text()
    page.locator('#close-present').click()
    export(page,'office',out/'deck.pptx',True);validate_xml(out/'deck.pptx')
    ppt=Presentation(out/'deck.pptx')
    assert len(ppt.slides)==2
    assert any('Test slide object' in sh.text for sh in ppt.slides[0].shapes if sh.has_text_frame)
    export(page,'native',out/'deck.amaker')
    native=json.loads((out/'deck.amaker').read_text())
    assert native['data']['slides'][1]['transition']=='morph'
    page.locator('#back').click()
    page.locator('#open-file').set_input_files(str(out/'deck.pptx'))
    page.locator('.slide-canvas').wait_for()
    assert len(page.locator('.thumb').all())==2
    save(page)
    page.locator('#back').click()
    page.reload()
    assert page.get_by_text('Smoke slides',exact=True).count()==1
    browser.close()
assert not errors,errors
print(f'Browser smoke test passed. Files validated with python-docx, openpyxl, python-pptx, XML and ZIP parsers. Artifacts: {out}')

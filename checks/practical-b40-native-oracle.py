import fitz
def verify_pdf(path,paper):
    dims={'A4':(210,297),'Letter':(279.4,215.9)}
    mm=72/25.4
    w,h=[v*mm for v in dims[paper]]
    with fitz.open(path) as doc:
        assert len(doc)==1
        page=doc[0]
        assert abs(page.rect.width-w)<.001 and abs(page.rect.height-h)<.001
        assert 'Measure between' in page.get_text() and '100 mm horizontal' in page.get_text()
        segments=[(a,b) for d in page.get_drawings() for style,a,b in d['items'] if style=='l']
        equal=lambda a,b: abs(a-b)<.002
        assert any(equal(b.x-a.x,100*mm) and equal(a.y,b.y) for a,b in segments)
        assert any(equal(a.x,b.x) and equal(a.y-b.y,100*mm) for a,b in segments)
        for i in range(1,21):
            length=(10 if i%5==0 else 5)*mm
            assert all(any(equal(a.x,b.x) and equal(a.x,x) and equal(abs(a.y-b.y),length) for a,b in segments) for x in (i*mm,w-i*mm))
            assert all(any(equal(a.y,b.y) and equal(a.y,y) and equal(abs(a.x-b.x),length) for a,b in segments) for y in (i*mm,h-i*mm))
if __name__=='__main__':
    from pathlib import Path
    from sys import argv
    for paper in ['A4','Letter']: verify_pdf(Path(argv[1])/(paper+'.pdf'),paper)
    print('PyMuPDF verified 100 mm axes and 80 correctly spaced edge marks per PDF')

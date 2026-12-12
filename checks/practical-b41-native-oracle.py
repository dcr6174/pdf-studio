import fitz

def verify_pdf(path, paper):
    expected=[['Amina','Diego','Chloe']] if paper=='A4' else [['Noor','René','Kenji','Sofia'],['Mika']]
    width,height=(210,297) if paper=='A4' else (215.9,279.4)
    with fitz.open(path) as pdf:
        assert len(pdf)==len(expected)
        for page, labels in zip(pdf,expected,strict=True):
            assert abs(page.rect.width-width*72/25.4)<.0001 and abs(page.rect.height-height*72/25.4)<.0001
            vector=page.get_drawings()
            assert len(vector)==2*len(labels)
            for index,(outline,fold) in enumerate(zip(vector[::2],vector[1::2],strict=True)):
                assert len(outline['items'])==4 and all(x[0]=='l' for x in outline['items']) and fold['items'][0][0]=='l'
                rectangle=outline['rect']
                assert abs(rectangle.width-176*72/25.4)<.001 and abs(rectangle.height-60*72/25.4)<.001
                a,b=fold['items'][0][1:]
                assert abs(rectangle.y0-(13+65*index)*72/25.4)<.001
                assert abs(a.y-(rectangle.y0+rectangle.y1)/2)<.001 and abs(b.y-a.y)<.001
                assert fold['dashes']!='[] 0'
            lines=[(tuple(round(v,8) for v in line['dir']), ''.join(s['text'] for s in line['spans'])) for block in page.get_text('dict')['blocks'] if 'lines' in block for line in block['lines']]
            assert lines==[(d,label) for label in labels for d in [(1.0,0.0),(-1.0,0.0)]],lines
